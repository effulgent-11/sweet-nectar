import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { citeSourceId, type BookSource, type Chapter } from '@nectar/schema';
import { err, warn, type Finding } from './findings';

/**
 * The source pack: the full text of every source, saved when it was read, so later steps
 * (writing, quote checks, the claim audit) all work from the same words and never from memory.
 */
export interface SourceText {
  id: string;
  text: string;
  fetchedOn: string;
}

export interface SourceTextStore {
  get(id: string): Promise<SourceText | null>;
  put(t: SourceText): Promise<void>;
}

export class MemorySourceStore implements SourceTextStore {
  private m = new Map<string, SourceText>();
  async get(id: string) {
    return this.m.get(id) ?? null;
  }
  async put(t: SourceText) {
    this.m.set(t.id, t);
  }
}

/** `<dir>/<id>.txt` with the fetch date on the first line. */
export class DirSourceStore implements SourceTextStore {
  constructor(private readonly dir: string) {}
  private file(id: string) {
    if (!/^[A-Za-z0-9._-]+$/.test(id)) throw new Error(`unsafe source id "${id}"`);
    return path.join(this.dir, `${id}.txt`);
  }
  async get(id: string) {
    try {
      const raw = await fs.readFile(this.file(id), 'utf8');
      const m = /^fetched: (\d{4}-\d{2}-\d{2})\n/.exec(raw);
      return { id, text: m ? raw.slice(m[0].length) : raw, fetchedOn: m?.[1] ?? 'unknown' };
    } catch {
      return null;
    }
  }
  async put(t: SourceText) {
    await fs.mkdir(this.dir, { recursive: true });
    await fs.writeFile(this.file(t.id), `fetched: ${t.fetchedOn}\n${t.text}`);
  }
}

// ---------- fetching ----------

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article|pre|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();
}

const run = promisify(execFile);

/** Fetches a source's text: HTML is stripped to text; PDFs go through `pdftotext` (poppler) when installed. */
export async function fetchSourceText(url: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const res = await fetchImpl(url, { redirect: 'follow', headers: { 'user-agent': 'sweet-nectar-course-engine/0.1' } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const type = res.headers.get('content-type') ?? '';
  if (type.includes('pdf') || url.toLowerCase().endsWith('.pdf')) {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'nectar-src-'));
    const pdf = path.join(tmp, 'source.pdf');
    await fs.writeFile(pdf, Buffer.from(await res.arrayBuffer()));
    try {
      const { stdout } = await run('pdftotext', ['-layout', '-enc', 'UTF-8', pdf, '-'], { maxBuffer: 64 * 1024 * 1024 });
      return stdout;
    } catch {
      throw new Error(`${url} is a PDF and pdftotext is not installed. Install poppler, or save the text by hand.`);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  }
  const body = await res.text();
  return type.includes('html') || /^\s*<(!doctype|html)/i.test(body) ? htmlToText(body) : body;
}

/** Fetches every source with a URL that the store does not hold yet. Returns ids that could not be opened. */
export async function fillSourceStore(sources: BookSource[], store: SourceTextStore, today: string, fetchImpl: typeof fetch = fetch) {
  const failed: { id: string; reason: string }[] = [];
  const byUrl = new Map<string, string>(); // one download per URL, however many ids share it
  for (const s of sources) {
    if (await store.get(s.id)) continue;
    const seen = s.url ? byUrl.get(s.url) : undefined;
    if (seen !== undefined) {
      await store.put({ id: s.id, text: seen, fetchedOn: today });
      continue;
    }
    if (!s.url) {
      failed.push({ id: s.id, reason: 'no URL; save its text by hand' });
      continue;
    }
    try {
      const text = await fetchSourceText(s.url, fetchImpl);
      byUrl.set(s.url, text);
      await store.put({ id: s.id, text, fetchedOn: today });
    } catch (e) {
      failed.push({ id: s.id, reason: (e as Error).message });
    }
  }
  return failed;
}

// ---------- quotes ----------

/** Lowercase, unify quotes and dashes, drop hyphenated line breaks, collapse whitespace. */
export function normaliseForMatch(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”‟″]/g, '"')
    .replace(/[‐-―−]/g, '-')
    .replace(/-\s*\n\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export type QuoteMatch = 'exact' | 'close' | 'missing';

/** Finds a quote in source text: exact after normalisation, or `close` if 90% of its words appear in order in one window. */
export function matchQuote(quote: string, sourceText: string): QuoteMatch {
  const q = normaliseForMatch(quote);
  const s = normaliseForMatch(sourceText);
  if (s.includes(q)) return 'exact';
  // Fuzzy pass compares words without punctuation, so "flattened." matches "flattened".
  const bare = (x: string) => x.split(' ').map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean);
  const qw = bare(q);
  const sw = bare(s);
  const need = Math.ceil(qw.length * 0.9);
  const first = new Map<string, number[]>();
  sw.forEach((w, i) => first.set(w, [...(first.get(w) ?? []), i]));
  // Try each place the quote's first few words could start, and count words matched in order.
  const starts = new Set<number>();
  for (let k = 0; k < Math.min(4, qw.length); k++) for (const i of first.get(qw[k]!) ?? []) starts.add(Math.max(0, i - k));
  for (const st of starts) {
    let j = st;
    let hit = 0;
    const end = st + Math.ceil(qw.length * 1.3) + 2;
    for (const w of qw) {
      let found = -1;
      for (let x = j; x < Math.min(end, sw.length); x++)
        if (sw[x] === w) {
          found = x;
          break;
        }
      if (found >= 0) {
        hit++;
        j = found + 1;
      }
    }
    if (hit >= need) return 'close';
  }
  return 'missing';
}

/** Checks every quoted citation in a chapter against the source pack. */
export async function checkQuotes(c: Chapter, store: SourceTextStore): Promise<{ findings: Finding[]; traced: number; untraceable: number }> {
  const f: Finding[] = [];
  let traced = 0;
  let untraceable = 0;
  const missingText = new Map<string, number>();
  const visit = async (at: string, cites: (string | { source: string; quote?: string })[]) => {
    for (const [i, ct] of cites.entries()) {
      if (typeof ct === 'string' || !ct.quote) {
        untraceable++;
        continue;
      }
      const src = await store.get(citeSourceId(ct));
      if (!src) {
        untraceable++;
        missingText.set(ct.source, (missingText.get(ct.source) ?? 0) + 1);
        continue;
      }
      const m = matchQuote(ct.quote, src.text);
      if (m === 'exact') traced++;
      else if (m === 'close') {
        traced++;
        f.push(warn('QUOTE_CLOSE', `${at}.cites[${i}]`, `quote differs slightly from "${ct.source}"; copy it word for word`));
      } else f.push(err('QUOTE_NOT_FOUND', `${at}.cites[${i}]`, `quote not found in "${ct.source}": "${ct.quote.slice(0, 80)}…"`));
    }
  };
  for (const [si, s] of c.sections.entries())
    for (const [bi, b] of s.blocks.entries()) if ('cites' in b) await visit(`sections[${si}].blocks[${bi}]`, b.cites);
  for (const [id, n] of missingText)
    f.push(warn('QUOTE_NO_SOURCE_TEXT', 'sources', `${n} quote(s) from "${id}" could not be checked: its text is not saved (run fetch-sources)`));
  return { findings: f, traced, untraceable };
}

// ---------- retrieval for the writer and auditor ----------

export interface Passage {
  sourceId: string;
  index: number;
  text: string;
}

export function chunk(sourceId: string, text: string, size = 1200, overlap = 200): Passage[] {
  const out: Passage[] = [];
  const paras = text.split(/\n\s*\n/);
  let buf = '';
  const flush = () => {
    if (buf.trim()) out.push({ sourceId, index: out.length, text: buf.trim() });
  };
  for (const p of paras) {
    if (buf.length + p.length > size && buf) {
      flush();
      buf = buf.slice(-overlap);
    }
    buf += (buf ? '\n\n' : '') + p;
    while (buf.length > size * 2) {
      out.push({ sourceId, index: out.length, text: buf.slice(0, size) });
      buf = buf.slice(size - overlap);
    }
  }
  flush();
  return out;
}

const STOP = new Set('the a an and or of to in is are be for on with as by that this it its at from was were which can not but if then than so into their there these those such may also more most other some any each how what when where who why'.split(' '));
const terms = (s: string) => normaliseForMatch(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w));

/** BM25 ranking over passages: enough to pick the right pages of a source for a chapter. */
export function rankPassages(query: string, passages: Passage[], k = 12): Passage[] {
  const qs = [...new Set(terms(query))];
  const docs = passages.map((p) => terms(p.text));
  const avg = docs.reduce((s, d) => s + d.length, 0) / Math.max(1, docs.length);
  const df = new Map<string, number>();
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);
  const N = docs.length;
  const scored = docs.map((d, i) => {
    const tf = new Map<string, number>();
    for (const t of d) tf.set(t, (tf.get(t) ?? 0) + 1);
    let s = 0;
    for (const q of qs) {
      const n = tf.get(q);
      if (!n) continue;
      const idf = Math.log(1 + (N - (df.get(q) ?? 0) + 0.5) / ((df.get(q) ?? 0) + 0.5));
      s += (idf * n * 2.2) / (n + 1.2 * (0.25 + (0.75 * d.length) / avg));
    }
    return { p: passages[i]!, s };
  });
  return scored
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, k)
    .map((x) => x.p);
}
