import { ChapterSchema, citeSourceId, type Block, type Chapter, type Cite } from '@nectar/schema';
import { BANNED_CLICHES } from '@nectar/quality-gates';
import { err, warn, type Finding } from './findings';
import { checkWidget } from './widgets';

/** Labels the constitution forbids anywhere in learner-facing text. */
const FORBIDDEN_LABELS = [/socratic ai tutor/i, /active companion/i, /ai-native studio/i];
const MAX_PROSE_RUN_WORDS = 150;

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Every learner-facing string in the chapter with its location, for text-wide checks. */
export function chapterTexts(c: Chapter): { at: string; text: string }[] {
  const out: { at: string; text: string }[] = [];
  const add = (at: string, text: string | undefined | null) => {
    if (text) out.push({ at, text });
  };
  add('headline', c.headline);
  add('opener.lead', c.opener.lead);
  c.opener.body.forEach((t, i) => add(`opener.body[${i}]`, t));
  add('opener.hook.question', c.opener.hook.question);
  c.opener.hook.options.forEach((t, i) => add(`opener.hook.options[${i}]`, t));
  add('opener.hook.resolution', c.opener.hook.resolution);
  c.sections.forEach((s, si) => {
    add(`sections[${si}].title`, s.title);
    add(`sections[${si}].inShort`, s.inShort);
    s.blocks.forEach((b, bi) => {
      const at = `sections[${si}].blocks[${bi}]`;
      switch (b.type) {
        case 'p':
          add(at, b.text);
          break;
        case 'list':
          b.items.forEach((t, i) => add(`${at}.items[${i}]`, t));
          break;
        case 'callout':
          add(at, b.text);
          break;
        case 'figure':
        case 'table':
          add(`${at}.caption`, b.caption);
          break;
        case 'check':
          add(at, b.question);
          b.options.forEach((o, i) => {
            add(`${at}.options[${i}]`, o.text);
            add(`${at}.options[${i}].feedback`, o.feedback);
          });
          break;
        default:
          break;
      }
    });
  });
  c.mistakes.forEach((m, i) => {
    add(`mistakes[${i}].claim`, m.claim);
    add(`mistakes[${i}].whyTempting`, m.whyTempting);
    add(`mistakes[${i}].truth`, m.truth);
  });
  add('explainBack.prompt', c.explainBack.prompt);
  add('explainBack.modelAnswer', c.explainBack.modelAnswer);
  c.finalCheck.forEach((q, i) => {
    add(`finalCheck[${i}]`, q.question);
    q.options.forEach((o, j) => add(`finalCheck[${i}].options[${j}].feedback`, o.feedback));
  });
  c.summary.points.forEach((t, i) => add(`summary.points[${i}]`, t));
  return out;
}

export interface LintResult {
  chapter: Chapter | null;
  findings: Finding[];
  /** Displayed numbers each figure will compute, keyed by location. */
  widgetFacts: { at: string; title: string; facts: string[] }[];
}

/**
 * Deterministic checks: schema, structure, citations resolve, widget data and maths, editorial rules.
 * No model, no network. Runs in CI over every chapter in the repo.
 */
export function lintChapter(raw: unknown): LintResult {
  const parsed = ChapterSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      chapter: null,
      widgetFacts: [],
      findings: parsed.error.issues.map((i) => err('SCHEMA', i.path.join('.') || '(root)', i.message)),
    };
  }
  const c = parsed.data;
  const f: Finding[] = [];
  const widgetFacts: LintResult['widgetFacts'] = [];

  // --- identity and links
  if (!c.number.startsWith(`${c.module}.`)) f.push(err('NUMBER_MODULE', 'number', `chapter ${c.number} is not in module ${c.module}`));
  if (c.opener.hook.best >= c.opener.hook.options.length) f.push(err('HOOK_BEST', 'opener.hook.best', 'points past the last option'));
  const cmp = (a: string, b: string) => {
    const [am, ac] = a.split('.').map(Number) as [number, number];
    const [bm, bc] = b.split('.').map(Number) as [number, number];
    return am - bm || ac - bc;
  };
  c.prerequisites.forEach((p, i) => {
    if (cmp(p, c.number) >= 0) f.push(err('PREREQ_ORDER', `prerequisites[${i}]`, `${p} is not before ${c.number}`));
  });
  if (c.summary.next && cmp(c.summary.next.number, c.number) <= 0) f.push(err('NEXT_ORDER', 'summary.next', `next chapter ${c.summary.next.number} is not after ${c.number}`));

  // --- citations
  const sourceIds = new Set(c.sources.map((s) => s.id));
  if (sourceIds.size !== c.sources.length) f.push(err('SOURCE_DUPLICATE', 'sources', 'two sources share an id'));
  const used = new Set<string>();
  const checkCites = (at: string, cites: Cite[]) =>
    cites.forEach((ct, i) => {
      const id = citeSourceId(ct);
      used.add(id);
      if (!sourceIds.has(id)) f.push(err('CITE_UNKNOWN', `${at}.cites[${i}]`, `cites "${id}", which is not in sources`));
    });

  // --- sections and blocks
  const sectionIds = new Set<string>();
  const blockIds = new Set<string>();
  const mistakeIds = new Set(c.mistakes.map((m) => m.id));
  const correctPositions: number[] = [];
  let figures = 0;
  let checks = 0;

  const checkCheck = (at: string, q: { options: { correct?: boolean; misconception?: string; feedback: string }[] }) => {
    const nCorrect = q.options.filter((o) => o.correct === true).length;
    if (nCorrect !== 1) f.push(err('CHECK_CORRECT_COUNT', at, `${nCorrect} options are marked correct; exactly one must be`));
    correctPositions.push(q.options.findIndex((o) => o.correct === true));
    q.options.forEach((o, i) => {
      if (o.misconception && !mistakeIds.has(o.misconception)) f.push(err('CHECK_MISCONCEPTION', `${at}.options[${i}]`, `misconception "${o.misconception}" is not in mistakes`));
      if (/^\s*(in)?correct\.?\s*$/i.test(o.feedback)) f.push(err('CHECK_FEEDBACK', `${at}.options[${i}]`, 'feedback must say why, not just right or wrong'));
    });
  };

  c.sections.forEach((s, si) => {
    const sat = `sections[${si}]`;
    if (sectionIds.has(s.id)) f.push(err('SECTION_ID_DUPLICATE', sat, `section id "${s.id}" repeats`));
    sectionIds.add(s.id);
    let checksHere = 0;
    let proseRun = 0;
    let proseRunStart = '';
    let citedHere = 0;
    s.blocks.forEach((b: Block, bi) => {
      const at = `${sat}.blocks[${bi}]`;
      if ('id' in b && b.id) {
        if (b.type !== 'check' && blockIds.has(b.id)) f.push(err('BLOCK_ID_DUPLICATE', at, `id "${b.id}" repeats`));
        blockIds.add(b.id);
      }
      if ('cites' in b) {
        checkCites(at, b.cites);
        if (b.cites.length) citedHere++;
      }
      if (b.type === 'p' || b.type === 'list') {
        if (proseRun === 0) proseRunStart = at;
        proseRun += b.type === 'p' ? words(b.text) : b.items.reduce((n, t) => n + words(t), 0);
        if (proseRun > MAX_PROSE_RUN_WORDS) {
          f.push(warn('LOAD_PROSE_RUN', proseRunStart, `more than ${MAX_PROSE_RUN_WORDS} words of prose in a row before a figure, check, table, code or diagram`));
          proseRun = -Infinity; // report once per run
        }
      } else {
        proseRun = 0;
      }
      if (b.type === 'figure') {
        figures++;
        const wc = checkWidget(b.widget, `${at}.widget`);
        f.push(...wc.findings);
        widgetFacts.push({ at, title: b.title, facts: wc.facts });
      }
      if (b.type === 'table') {
        b.rows.forEach((r, ri) => {
          if (r.length !== b.columns.length) f.push(err('TABLE_SHAPE', `${at}.rows[${ri}]`, `${r.length} cells for ${b.columns.length} columns`));
        });
      }
      if (b.type === 'flow' && b.highlight >= b.steps.length) f.push(err('FLOW_HIGHLIGHT', at, 'highlight points past the last step'));
      if (b.type === 'check') {
        checks++;
        checksHere++;
        checkCheck(at, b);
      }
    });
    if (checksHere > 1) f.push(err('CHECK_PER_SECTION', sat, `${checksHere} quick checks; at most one per section`));
    const hasProse = s.blocks.some((b) => b.type === 'p' || b.type === 'list');
    if (hasProse && citedHere === 0) f.push(warn('SECTION_UNCITED', sat, `"${s.title}" cites no source`));
  });
  if (figures === 0) f.push(err('FIGURE_MISSING', 'sections', 'no interactive figure in the chapter'));
  if (checks < 2) f.push(err('CHECK_COUNT', 'sections', `${checks} quick checks; at least 2`));
  c.finalCheck.forEach((q, i) => checkCheck(`finalCheck[${i}]`, q));
  if (correctPositions.length >= 4 && new Set(correctPositions).size === 1)
    f.push(warn('CHECK_POSITION_FIXED', 'sections', `the correct answer is always option ${correctPositions[0]! + 1}`));

  // --- sources and invented examples
  c.sources.forEach((s, i) => {
    if (!used.has(s.id)) f.push(warn('SOURCE_UNUSED', `sources[${i}]`, `"${s.title}" is listed but never cited`));
  });
  const hasMadeUpData = c.sections.some((s) => s.blocks.some((b) => b.type === 'figure' && ['distribution', 'scatter2d', 'tokenizer'].includes(b.widget.kind)));
  if (hasMadeUpData && c.invented.length === 0)
    f.push(warn('INVENTED_UNDECLARED', 'invented', 'figures hold example data; say in `invented` which examples and numbers are made up'));

  // --- editorial rules
  for (const { at, text: original } of chapterTexts(c)) {
    // Straighten curly quotes so "Let’s dive in" is caught like "Let's dive in".
    const text = original.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
    if (/<\/?[a-z][^>]*>/i.test(text)) f.push(err('MARKUP_HTML', at, 'HTML is not allowed; use the inline markup in the format'));
    for (const re of BANNED_CLICHES) {
      const m = text.match(re);
      if (m) f.push(err('EDITORIAL_BANNED_CLICHE', at, `filler phrase "${m[0]}"`));
    }
    for (const re of FORBIDDEN_LABELS) {
      const m = text.match(re);
      if (m) f.push(err('EDITORIAL_FORBIDDEN_LABEL', at, `forbidden label "${m[0]}"`));
    }
  }
  if (c.verification === undefined && c.provenance?.by === 'engine')
    f.push(warn('UNVERIFIED', 'verification', 'engine-written chapter has not been through the verification pass'));

  return { chapter: c, findings: f, widgetFacts };
}
