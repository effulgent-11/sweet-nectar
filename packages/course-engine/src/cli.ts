/**
 * pnpm engine <command>
 *
 *   gate [dir...]                 Deterministic checks on every chapter under the dirs (CI). No model calls.
 *   fetch-sources <book>          Save the text of every source in courses/<book>/sources.json.
 *   plan <brief.json>             Plan a book from a brief and courses/<id>/sources.json; writes book.json.
 *   write <book> <n> [--example f] Write, verify and revise one chapter. Saves it only if it passes.
 *   verify <book> <n> [--deep]    Verify a saved chapter. --deep adds the model checks (re-solve, claim audit).
 *   spend                         Spend so far, by course and chapter.
 *
 * Options: --root <dir> (default: the repo's courses/), --chapter-usd, --course-usd, --max-chapters.
 * Model calls need Anthropic credentials in the environment (ANTHROPIC_API_KEY or `ant auth login`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CostLedger, DEFAULT_CAPS, type Caps } from './budget';
import { planBook, type CourseBrief } from './curriculum';
import { AnthropicTransport, Engine } from './llm';
import { fillSourceStore } from './sources';
import { FileCourseStore } from './store';
import { verifyChapter } from './verify';
import { produceChapter } from './writer';
import type { Finding } from './findings';

const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const flag = (name: string) => {
  const i = argv.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const v = argv[i + 1];
  argv.splice(i, v && !v.startsWith('--') ? 2 : 1);
  return v && !v.startsWith('--') ? v : 'true';
};
const root = path.resolve(flag('root') ?? path.resolve(here, '../../../courses'));
const deep = flag('deep') === 'true';
const exampleFile = flag('example');
const caps: Caps = {
  ...DEFAULT_CAPS,
  ...(flag('chapter-usd') ? { perChapterUsd: Number(flag('chapter-usd')) } : {}),
  ...(flag('course-usd') ? { perCourseUsd: Number(flag('course-usd')) } : {}),
  ...(flag('max-chapters') ? { maxChaptersPerCourse: Number(flag('max-chapters')) } : {}),
};
const [cmd, ...rest] = argv;
const today = () => new Date().toISOString().slice(0, 10);
const store = new FileCourseStore(root);

const print = (fs_: Finding[]) => {
  for (const f of fs_) console.log(`  ${f.severity === 'error' ? 'ERROR' : 'warn '} ${f.code} ${f.at}: ${f.message}`);
};

async function engine() {
  return new Engine(new AnthropicTransport(), new CostLedger(caps, await store.ledger()));
}

function chapterFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory() && !['drafts', 'reports', 'source-text', 'node_modules'].includes(e.name)) out.push(...chapterFiles(p));
    else if (e.isFile() && /^\d+\.\d+\.json$/.test(e.name) && path.basename(dir) === 'chapters') out.push(p);
  }
  return out.sort();
}

async function main() {
  switch (cmd) {
    case 'gate': {
      const dirs = rest.length ? rest.map((d) => path.resolve(d)) : [root];
      const files = dirs.flatMap(chapterFiles);
      let failed = 0;
      for (const file of files) {
        const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
        const bookDir = path.dirname(path.dirname(file));
        const { DirSourceStore } = await import('./sources');
        const { report } = await verifyChapter(raw, { sources: new DirSourceStore(path.join(bookDir, 'source-text')) });
        const label = path.relative(process.cwd(), file);
        console.log(`${report.passed ? 'PASS' : 'FAIL'}  ${label}  score ${report.score}`);
        if (!report.passed) failed++;
        print(report.findings);
      }
      console.log(files.length ? `\n${files.length - failed}/${files.length} chapters passed the deterministic chapter gate.` : 'No chapters found.');
      process.exit(failed ? 1 : 0);
    }
    case 'fetch-sources': {
      const [bookId] = rest;
      if (!bookId) throw new Error('usage: fetch-sources <book>');
      const sources = await store.sources(bookId);
      const failed = await fillSourceStore(sources, store.sourceText(bookId), today());
      console.log(`${sources.length - failed.length}/${sources.length} sources saved.`);
      for (const f of failed) console.log(`  could not open ${f.id}: ${f.reason}`);
      break;
    }
    case 'plan': {
      const [briefFile] = rest;
      if (!briefFile) throw new Error('usage: plan <brief.json>');
      const brief = JSON.parse(fs.readFileSync(briefFile, 'utf8')) as CourseBrief;
      const e = await engine();
      const r = await planBook(brief, await store.sources(brief.id), e);
      await store.saveLedger(e.ledger.entries);
      print(r.findings);
      if (r.findings.some((f) => f.severity === 'error')) {
        console.log('Plan not saved: fix the errors above.');
        process.exit(1);
      }
      await store.saveBook(r.book);
      console.log(`Saved ${path.join(root, brief.id, 'book.json')}. Parked: ${r.parked.join(', ') || 'none'}. Spent $${e.ledger.spentOnCourse(brief.id).toFixed(2)}.`);
      break;
    }
    case 'write': {
      const [bookId, n] = rest;
      if (!bookId || !n) throw new Error('usage: write <book> <n>');
      const book = await store.book(bookId);
      if (!book) throw new Error(`no ${bookId}/book.json`);
      if (await store.chapter(bookId, n)) throw new Error(`${bookId} ${n} already exists; delete it first to rewrite it`);
      const e = await engine();
      const r = await produceChapter({
        book,
        number: n,
        sources: await store.sources(bookId),
        store: store.sourceText(bookId),
        engine: e,
        example: exampleFile ? JSON.parse(fs.readFileSync(exampleFile, 'utf8')) : undefined,
        today: today(),
      });
      await store.saveLedger(e.ledger.entries);
      if (r.report) await store.saveReport(bookId, r.report);
      if (r.status === 'verified' && r.chapter) await store.saveChapter(r.chapter);
      else if (r.chapter) await store.saveDraft(r.chapter, r.report);
      console.log(`${n}: ${r.status} after ${r.rounds} revision(s), $${r.costUsd.toFixed(2)}${r.message ? ` (${r.message})` : ''}`);
      if (r.report) print(r.report.findings);
      process.exit(r.status === 'verified' ? 0 : 1);
    }
    case 'verify': {
      const [bookId, n] = rest;
      if (!bookId || !n) throw new Error('usage: verify <book> <n> [--deep]');
      const c = await store.chapter(bookId, n);
      if (!c) throw new Error(`no ${bookId}/chapters/${n}.json`);
      const e = deep ? await engine() : undefined;
      const { report } = await verifyChapter(c, { sources: store.sourceText(bookId), engine: e, today: today() });
      if (e) await store.saveLedger(e.ledger.entries);
      await store.saveReport(bookId, report);
      console.log(`${n}: ${report.passed ? 'PASS' : 'FAIL'}, score ${report.score}`, report.counts);
      print(report.findings);
      process.exit(report.passed ? 0 : 1);
    }
    case 'spend': {
      const l = new CostLedger(caps, await store.ledger());
      const by = new Map<string, number>();
      for (const e of l.entries) by.set(`${e.course} ${e.chapter ?? '(plan)'}`, (by.get(`${e.course} ${e.chapter ?? '(plan)'}`) ?? 0) + e.usd);
      for (const [k, v] of [...by].sort()) console.log(`${k.padEnd(30)} $${v.toFixed(2)}`);
      console.log(`Total $${l.spent().toFixed(2)}`);
      break;
    }
    default:
      console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
      process.exit(cmd ? 1 : 0);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
