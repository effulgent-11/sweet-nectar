import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bookChapters, ChapterSchema, type Book, type BookSource, type Chapter } from '@nectar/schema';
import { BudgetExceededError } from './budget';
import type { Finding } from './findings';
import type { Engine } from './llm';
import { REVISER_SYSTEM, WRITER_SYSTEM } from './prompts';
import { chunk, rankPassages, type SourceTextStore } from './sources';
import { stampVerification, verifyChapter, type VerificationReport } from './verify';

const here = path.dirname(fileURLToPath(import.meta.url));

/** The chapter format specification the writer follows: docs/chapter-format.md in the repo. */
export function loadFormatSpec(file = path.resolve(here, '../../../docs/chapter-format.md')): string {
  return fs.readFileSync(file, 'utf8');
}

/** What the writer returns: a chapter without the verification record. */
const WriterChapter = ChapterSchema.omit({ verification: true });

export interface WriteContext {
  book: Book;
  number: string;
  sources: BookSource[];
  store: SourceTextStore;
  engine: Engine;
  /** A verified chapter shown as the standard to match. */
  example?: Chapter;
  formatSpec?: string;
  today: string;
  /** Who asked for this chapter, for the per-learner cap. Omit for batch runs. */
  learner?: string;
  passagesPerSource?: number;
}

function chapterBrief(ctx: WriteContext) {
  const all = bookChapters(ctx.book);
  const i = all.findIndex((c) => c.number === ctx.number);
  if (i < 0) throw new Error(`chapter ${ctx.number} is not in ${ctx.book.id}`);
  const me = all[i]!;
  if (me.meta.status === 'parked') throw new Error(`chapter ${ctx.number} is parked: ${me.meta.parkedReason ?? 'not enough sources'}`);
  return { me, prev: all[i - 1], next: all[i + 1], all };
}

async function passagesFor(ctx: WriteContext, query: string, ids: string[]) {
  const out: string[] = [];
  const used: { id: string; fetchedOn: string; n: number }[] = [];
  for (const id of ids) {
    const src = await ctx.store.get(id);
    if (!src) continue;
    const ps = rankPassages(query, chunk(id, src.text), ctx.passagesPerSource ?? 6);
    used.push({ id, fetchedOn: src.fetchedOn, n: ps.length });
    for (const p of ps) out.push(`<passage source="${id}" n="${p.index}">\n${p.text}\n</passage>`);
  }
  return { text: out.join('\n\n'), used };
}

function sourceCards(ctx: WriteContext, used: { id: string; fetchedOn: string; n: number }[]) {
  return used
    .map((u) => {
      const s = ctx.sources.find((x) => x.id === u.id);
      return s ? `- id "${s.id}", title "${s.title}", kind "${s.kind}"${s.url ? `, url ${s.url}` : ''}, readOn "${u.fetchedOn}", read "${u.n} passages selected by the engine for this chapter, read word for word"` : '';
    })
    .filter(Boolean)
    .join('\n');
}

/** Fills the fields the engine owns, so a model cannot get them wrong. */
function finalise(c: Chapter, ctx: WriteContext, used: { id: string; fetchedOn: string }[], costUsd: number): Chapter {
  const { me } = chapterBrief(ctx);
  const dates = new Map(used.map((u) => [u.id, u.fetchedOn]));
  return {
    ...c,
    book: ctx.book.id,
    number: me.number,
    module: me.module,
    title: me.title,
    objective: me.objective,
    sources: c.sources.map((s) => ({ ...s, readOn: dates.get(s.id) ?? s.readOn })),
    provenance: { by: 'engine', model: ctx.engine.roles.writer.model, costUsd: Number(costUsd.toFixed(4)), createdOn: ctx.today },
  };
}

export async function writeChapter(ctx: WriteContext): Promise<{ chapter: Chapter; passages: string; used: { id: string; fetchedOn: string; n: number }[] }> {
  const { me, prev, next } = chapterBrief(ctx);
  const basis = me.meta.basis.length ? me.meta.basis : ctx.sources.map((s) => s.id);
  const { text: passages, used } = await passagesFor(ctx, `${me.title}. ${me.objective}`, basis);
  if (!used.length) throw new Error(`no saved source text for chapter ${me.number}; fetch its sources first`);
  const spec = ctx.formatSpec ?? loadFormatSpec();
  const scope = { course: ctx.book.id, chapter: me.number, learner: ctx.learner };
  const prompt = `<format>
${spec}
</format>

<book>
Title: ${ctx.book.title}
Reader: ${ctx.book.reader}
End point: ${ctx.book.endPoint}
</book>

<chapter>
Number: ${me.number} (module ${me.module}, "${me.moduleTitle}")
Title: ${me.title}
Objective: ${me.objective}
Prerequisites: ${me.meta.prerequisites.join(', ') || 'none'}
Previous chapter: ${prev ? `${prev.number} ${prev.title}` : 'none'}
Next chapter: ${next ? `${next.number} ${next.title}` : 'none (this is the last chapter, so summary.next is null)'}
</chapter>

<sources>
Use these exact source entries in "sources" (add "supports" for each one you cite). Cite no other source.
${sourceCards(ctx, used)}
</sources>

<passages>
${passages}
</passages>
${ctx.example ? `\n<example_chapter>\nA verified chapter from the same book. Match its standard, not its topic.\n${JSON.stringify({ ...ctx.example, verification: undefined })}\n</example_chapter>\n` : ''}
Write chapter ${me.number} now as one JSON object.`;
  const startSpend = ctx.engine.ledger.spentOnChapter(ctx.book.id, me.number);
  const raw = await ctx.engine.json({ role: 'writer', system: WRITER_SYSTEM, prompt }, WriterChapter, scope);
  const cost = ctx.engine.ledger.spentOnChapter(ctx.book.id, me.number) - startSpend;
  return { chapter: finalise(raw as Chapter, ctx, used, cost), passages, used };
}

export async function reviseChapter(ctx: WriteContext, c: Chapter, findings: Finding[], passages: string): Promise<Chapter> {
  const scope = { course: ctx.book.id, chapter: c.number, learner: ctx.learner };
  const prompt = `<problems>
${findings.map((f, i) => `${i + 1}. [${f.severity}] ${f.code} at ${f.at}: ${f.message}`).join('\n')}
</problems>

<passages>
${passages}
</passages>

<chapter>
${JSON.stringify({ ...c, verification: undefined })}
</chapter>

Return the complete corrected chapter JSON.`;
  const raw = await ctx.engine.json({ role: 'reviser', system: REVISER_SYSTEM, prompt }, WriterChapter, scope);
  const readOn = new Map(c.sources.map((s) => [s.id, s.readOn]));
  const r = raw as Chapter;
  return {
    ...r,
    book: c.book,
    number: c.number,
    module: c.module,
    title: c.title,
    objective: c.objective,
    sources: r.sources.map((s) => ({ ...s, readOn: readOn.get(s.id) ?? s.readOn })),
    provenance: c.provenance,
  };
}

export type ProduceStatus = 'verified' | 'needs-review' | 'over-budget';

export interface ProduceResult {
  status: ProduceStatus;
  chapter: Chapter | null;
  report: VerificationReport | null;
  rounds: number;
  costUsd: number;
  message?: string;
}

/**
 * Write, verify, revise, verify again: at most `maxRevisions` revisions. A chapter that still has
 * errors is returned as needs-review and is never published to learners.
 */
export async function produceChapter(ctx: WriteContext, maxRevisions = 2): Promise<ProduceResult> {
  const before = ctx.engine.ledger.spentOnChapter(ctx.book.id, ctx.number);
  const spent = () => ctx.engine.ledger.spentOnChapter(ctx.book.id, ctx.number) - before;
  const history = { claimsFixed: 0, claimsRemoved: 0, questionsFixed: 0, notes: [] as string[] };
  let chapter: Chapter | null = null;
  let report: VerificationReport | null = null;
  let passages = '';
  let round = 0;
  try {
    const w = await writeChapter(ctx);
    chapter = w.chapter;
    passages = w.passages;
    for (round = 0; ; round++) {
      const v = await verifyChapter(chapter, { sources: ctx.store, engine: ctx.engine, scope: { course: ctx.book.id, chapter: ctx.number, learner: ctx.learner }, today: ctx.today });
      report = v.report;
      if (report.passed) {
        const stamped = stampVerification(v.chapter!, report, history, ctx.today);
        stamped.provenance = { ...stamped.provenance!, costUsd: Number(spent().toFixed(4)) };
        return { status: 'verified', chapter: stamped, report, rounds: round, costUsd: spent() };
      }
      if (round >= maxRevisions) break;
      const errors = report.findings.filter((f) => f.severity === 'error');
      history.claimsFixed += errors.filter((f) => f.code.startsWith('CLAIM_') || f.code.startsWith('QUOTE_')).length;
      history.questionsFixed += errors.filter((f) => f.code === 'RESOLVE_MISMATCH').length;
      history.notes.push(`Round ${round + 1}: fixed ${errors.length} error(s): ${[...new Set(errors.map((e) => e.code))].join(', ')}.`);
      chapter = await reviseChapter(ctx, chapter, report.findings, passages);
    }
    return { status: 'needs-review', chapter, report, rounds: round, costUsd: spent(), message: `still ${report!.findings.filter((f) => f.severity === 'error').length} error(s) after ${maxRevisions} revision(s)` };
  } catch (e) {
    if (e instanceof BudgetExceededError) return { status: 'over-budget', chapter, report, rounds: round, costUsd: spent(), message: e.message };
    throw e;
  }
}
