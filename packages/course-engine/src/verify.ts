import { z } from 'zod';
import { citeSourceId, type Block, type Chapter, type Cite } from '@nectar/schema';
import { checkCodeBlocks } from './code';
import { err, warn, type Finding } from './findings';
import { lintChapter } from './lint';
import type { Engine } from './llm';
import { AUDITOR_SYSTEM, SOLVER_SYSTEM } from './prompts';
import { checkQuotes, chunk, rankPassages, type SourceTextStore } from './sources';
import type { LedgerScope } from './budget';

export interface VerifyOptions {
  /** Saved source text, for quote checks and the claim audit. */
  sources?: SourceTextStore;
  /** Model-backed checks (blind re-solve, claim audit). Without it only deterministic checks run. */
  engine?: Engine;
  scope?: LedgerScope;
  /** Skip running code blocks (they need the sandbox). */
  runCode?: boolean;
  today?: string;
}

export interface VerificationReport {
  chapter: string;
  passed: boolean;
  /** 0 to 100: 100 minus 15 per error and 3 per warning. Comparable across versions of a chapter. */
  score: number;
  findings: Finding[];
  counts: {
    claimsChecked: number;
    claimsSupported: number;
    quotesTraced: number;
    questionsResolved: number;
    questionsDisagreed: number;
    figuresChecked: number;
    codeBlocksRun: number;
  };
  ranModelChecks: boolean;
}

// ---------- blind re-solve ----------

const SolverReply = z.object({
  answers: z.array(
    z.object({
      id: z.string(),
      chosen: z.number().int().min(0),
      otherDefensible: z.array(z.number().int().min(0)).default([]),
      reasoning: z.string(),
    })
  ),
});

interface Question {
  id: string;
  at: string;
  question: string;
  options: string[];
  correct: number;
}

function questionsOf(c: Chapter): Question[] {
  const qs: Question[] = [];
  c.sections.forEach((s, si) =>
    s.blocks.forEach((b, bi) => {
      if (b.type === 'check')
        qs.push({ id: `s${si}b${bi}`, at: `sections[${si}].blocks[${bi}]`, question: b.question, options: b.options.map((o) => o.text), correct: b.options.findIndex((o) => o.correct === true) });
    })
  );
  c.finalCheck.forEach((q, i) =>
    qs.push({ id: `f${i}`, at: `finalCheck[${i}]`, question: q.question, options: q.options.map((o) => o.text), correct: q.options.findIndex((o) => o.correct === true) })
  );
  return qs;
}

/** The chapter as a reader sees it, with answers, feedback and verification removed. */
export function readerText(c: Chapter): string {
  const out: string[] = [`# ${c.headline}`, c.opener.lead, ...c.opener.body];
  const blockText = (b: Block): string | null => {
    switch (b.type) {
      case 'p':
        return b.text;
      case 'list':
        return b.items.map((t) => `- ${t}`).join('\n');
      case 'figure':
        return `[Figure: ${b.title}${b.caption ? ` — ${b.caption}` : ''}]`;
      case 'table':
        return `[Table: ${b.title}]\n${b.columns.join(' | ')}\n${b.rows.map((r) => r.join(' | ')).join('\n')}`;
      case 'flow':
        return `[Diagram: ${b.steps.join(' → ')}]`;
      case 'formula':
        return b.text;
      case 'code':
        return `\`\`\`${b.lang}\n${b.code}\n\`\`\``;
      case 'callout':
        return `${b.title}: ${b.text}`;
      case 'check':
        return null;
    }
  };
  for (const s of c.sections) {
    out.push(`## ${s.title}`);
    for (const b of s.blocks) {
      const t = blockText(b);
      if (t) out.push(t);
    }
    out.push(`In short: ${s.inShort}`);
  }
  out.push('## Common mistakes', ...c.mistakes.map((m) => `Mistake: ${m.claim} Truth: ${m.truth}`));
  out.push('## Summary', ...c.summary.points.map((p) => `- ${p}`));
  return out.join('\n\n');
}

async function blindResolve(c: Chapter, engine: Engine, scope: LedgerScope) {
  const qs = questionsOf(c);
  const prompt = `Chapter:\n\n${readerText(c)}\n\n---\nQuestions (options are numbered from 0):\n\n${qs
    .map((q) => `id ${q.id}: ${q.question}\n${q.options.map((o, i) => `  ${i}. ${o}`).join('\n')}`)
    .join('\n\n')}\n\nReply as {"answers":[{"id","chosen","otherDefensible":[indexes],"reasoning"}]} with one entry per question.`;
  const reply = await engine.json({ role: 'solver', system: SOLVER_SYSTEM, prompt }, SolverReply, scope);
  const f: Finding[] = [];
  let disagreed = 0;
  for (const q of qs) {
    const a = reply.answers.find((x) => x.id === q.id);
    if (!a) {
      f.push(warn('RESOLVE_SKIPPED', q.at, 'the re-solve pass returned no answer for this question'));
      continue;
    }
    if (a.chosen !== q.correct) {
      disagreed++;
      f.push(err('RESOLVE_MISMATCH', q.at, `an independent solver chose option ${a.chosen + 1} ("${q.options[a.chosen] ?? '?'}"), not the keyed option ${q.correct + 1}. Its reasoning: ${a.reasoning}`));
    } else if (a.otherDefensible.filter((i) => i !== q.correct).length) {
      f.push(warn('RESOLVE_AMBIGUOUS', q.at, `option(s) ${a.otherDefensible.map((i) => i + 1).join(', ')} could also be defended. ${a.reasoning}`));
    }
  }
  return { findings: f, resolved: qs.length, disagreed };
}

// ---------- claim audit ----------

const AuditReply = z.object({
  passages: z.array(
    z.object({
      n: z.number().int(),
      claims: z.array(
        z.object({
          claim: z.string(),
          verdict: z.enum(['supported', 'partly', 'unsupported', 'illustrative', 'no-source-needed']),
          problem: z.string().optional(),
        })
      ),
    })
  ),
});

interface AuditItem {
  n: number;
  at: string;
  text: string;
  cites: Cite[];
}

function auditItems(c: Chapter): AuditItem[] {
  const items: AuditItem[] = [];
  const push = (at: string, text: string, cites: Cite[] = []) => items.push({ n: items.length + 1, at, text, cites });
  c.opener.body.forEach((t, i) => push(`opener.body[${i}]`, t));
  c.sections.forEach((s, si) =>
    s.blocks.forEach((b, bi) => {
      const at = `sections[${si}].blocks[${bi}]`;
      if (b.type === 'p') push(at, b.text, b.cites);
      else if (b.type === 'list') push(at, b.items.join('\n'), b.cites);
      else if (b.type === 'callout') push(at, `${b.title}: ${b.text}`, b.cites);
      else if (b.type === 'table') push(at, `${b.title}\n${b.columns.join(' | ')}\n${b.rows.map((r) => r.join(' | ')).join('\n')}`, b.cites);
    })
  );
  c.mistakes.forEach((m, i) => push(`mistakes[${i}].truth`, m.truth));
  c.summary.points.forEach((p, i) => push(`summary.points[${i}]`, p));
  return items;
}

async function evidenceFor(item: AuditItem, c: Chapter, store: SourceTextStore | undefined): Promise<string> {
  const parts: string[] = [];
  const ids = [...new Set(item.cites.map(citeSourceId))];
  for (const ct of item.cites) if (typeof ct !== 'string' && ct.quote) parts.push(`[${ct.source}${ct.locator ? `, ${ct.locator}` : ''}] "${ct.quote}"`);
  if (store)
    for (const id of ids) {
      const src = await store.get(id);
      if (!src) continue;
      for (const p of rankPassages(item.text, chunk(id, src.text), 2)) parts.push(`[${id}, passage ${p.index}] ${p.text}`);
    }
  if (!parts.length && ids.length)
    parts.push(...ids.map((id) => `[${id}] (no text saved; the chapter says this source supports: ${c.sources.find((s) => s.id === id)?.supports ?? 'unknown'})`));
  return parts.length ? parts.join('\n') : '(no evidence cited)';
}

async function auditClaims(c: Chapter, engine: Engine, scope: LedgerScope, store: SourceTextStore | undefined, widgetFacts: { title: string; facts: string[] }[]) {
  const items = auditItems(c);
  const blocks: string[] = [];
  for (const it of items) blocks.push(`### Passage ${it.n}\nText: ${it.text}\nEvidence:\n${await evidenceFor(it, c, store)}`);
  const prompt = `Chapter "${c.headline}" (${c.book} ${c.number}).

Invented examples the chapter declares:
${c.invented.map((t) => `- ${t}`).join('\n') || '- none'}

Figure facts (computed by the same code that draws the figures):
${widgetFacts.map((w) => `${w.title}:\n${w.facts.map((x) => `  - ${x}`).join('\n')}`).join('\n') || '- none'}

${blocks.join('\n\n')}

Reply as {"passages":[{"n","claims":[{"claim","verdict","problem"}]}]} covering every passage.`;
  const reply = await engine.json({ role: 'auditor', system: AUDITOR_SYSTEM, prompt }, AuditReply, scope);
  const f: Finding[] = [];
  let checked = 0;
  let supported = 0;
  for (const p of reply.passages) {
    const it = items.find((i) => i.n === p.n);
    if (!it) continue;
    for (const cl of p.claims) {
      checked++;
      if (cl.verdict === 'supported') supported++;
      else if (cl.verdict === 'unsupported') f.push(err('CLAIM_UNSUPPORTED', it.at, `"${cl.claim}": ${cl.problem ?? 'not supported by the cited evidence'}`));
      else if (cl.verdict === 'partly') f.push(warn('CLAIM_PARTLY', it.at, `"${cl.claim}": ${cl.problem ?? 'only partly supported'}`));
    }
  }
  const covered = new Set(reply.passages.map((p) => p.n));
  const missed = items.filter((i) => !covered.has(i.n));
  if (missed.length) f.push(warn('AUDIT_INCOMPLETE', missed[0]!.at, `the audit skipped ${missed.length} passage(s)`));
  return { findings: f, checked, supported };
}

// ---------- the pass ----------

export const scoreOf = (findings: Finding[]) =>
  Math.max(0, 100 - 15 * findings.filter((x) => x.severity === 'error').length - 3 * findings.filter((x) => x.severity === 'warning').length);

/**
 * The verification pass, separate from writing. Deterministic checks always run; model checks
 * run when an engine is given. A chapter passes only with zero errors.
 */
export async function verifyChapter(raw: unknown, opts: VerifyOptions = {}): Promise<{ report: VerificationReport; chapter: Chapter | null }> {
  const lint = lintChapter(raw);
  const c = lint.chapter;
  const findings = [...lint.findings];
  const counts: VerificationReport['counts'] = {
    claimsChecked: 0,
    claimsSupported: 0,
    quotesTraced: 0,
    questionsResolved: 0,
    questionsDisagreed: 0,
    figuresChecked: lint.widgetFacts.length,
    codeBlocksRun: 0,
  };
  if (!c) {
    return { chapter: null, report: { chapter: String((raw as { number?: unknown })?.number ?? '?'), passed: false, score: 0, findings, counts, ranModelChecks: false } };
  }
  if (opts.sources) {
    const q = await checkQuotes(c, opts.sources);
    findings.push(...q.findings);
    counts.quotesTraced = q.traced;
  }
  if (opts.runCode !== false) {
    const code = await checkCodeBlocks(c);
    findings.push(...code.findings);
    counts.codeBlocksRun = code.ran;
  }
  let ranModelChecks = false;
  if (opts.engine) {
    const scope = opts.scope ?? { course: c.book, chapter: c.number };
    // One after the other, so each call's cost preflight sees the spend of the call before it.
    const solve = await blindResolve(c, opts.engine, scope);
    const audit = await auditClaims(c, opts.engine, scope, opts.sources, lint.widgetFacts);
    findings.push(...solve.findings, ...audit.findings);
    counts.questionsResolved = solve.resolved;
    counts.questionsDisagreed = solve.disagreed;
    counts.claimsChecked = audit.checked;
    counts.claimsSupported = audit.supported;
    ranModelChecks = true;
  }
  const passed = !findings.some((x) => x.severity === 'error');
  return { chapter: c, report: { chapter: c.number, passed, score: scoreOf(findings), findings, counts, ranModelChecks } };
}

/** Writes the playbook's verification record onto a chapter that passed. */
export function stampVerification(c: Chapter, report: VerificationReport, history: { claimsFixed: number; claimsRemoved: number; questionsFixed: number; notes: string[] }, today: string): Chapter {
  return {
    ...c,
    verification: {
      verifiedOn: today,
      claimsTraced: report.counts.claimsSupported + report.counts.quotesTraced,
      claimsFixed: history.claimsFixed,
      claimsRemoved: history.claimsRemoved,
      questionsResolved: report.counts.questionsResolved,
      questionsFixed: history.questionsFixed,
      figuresChecked: report.counts.figuresChecked,
      notes: history.notes,
      clickThrough: { desktop: 'pending', phone: 'pending' },
      engine: { score: report.score, ranModelChecks: report.ranModelChecks, counts: report.counts, warnings: report.findings.filter((f) => f.severity === 'warning') },
    },
  };
}
