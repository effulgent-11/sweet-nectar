import { z } from 'zod';
import { BOOK_FORMAT, bookChapters, type Book, type BookSource } from '@nectar/schema';
import type { Caps } from './budget';
import { err, warn, type Finding } from './findings';
import type { Engine } from './llm';
import { PLANNER_SYSTEM } from './prompts';

export interface CourseBrief {
  id: string;
  title: string;
  /** Who the reader is and what they already know. */
  reader: string;
  /** What the reader can do at the end. */
  endPoint: string;
  /** Topics to include or leave out, in plain words. */
  scope?: string;
}

const PlannerReply = z.object({
  modules: z
    .array(
      z.object({
        title: z.string().min(2),
        chapters: z
          .array(
            z.object({
              title: z.string().min(2),
              objective: z.string().min(10),
              basis: z.array(z.string()).default([]),
              prerequisites: z.array(z.string().regex(/^\d+\.\d+$/)).default([]),
            })
          )
          .min(1),
      })
    )
    .min(1),
});

/** Step 1 to 2 gate from the playbook: at least 5 sources of at least 3 kinds, every one opened and dated. */
export function gateSources(sources: BookSource[]): Finding[] {
  const f: Finding[] = [];
  if (sources.length < 5) f.push(err('SOURCES_TOO_FEW', 'sources', `${sources.length} sources; the playbook needs at least 5`));
  const kinds = new Set(sources.map((s) => s.kind));
  if (kinds.size < 3) f.push(err('SOURCES_TOO_NARROW', 'sources', `${kinds.size} kinds of source; the playbook needs at least 3`));
  if (!sources.some((s) => s.tier === 1)) f.push(warn('SOURCES_NO_TIER1', 'sources', 'no tier 1 source (the field’s own standard, official docs or original paper)'));
  return f;
}

/**
 * The curriculum inclusion rule: a chapter needs a tier 1 source, or two independent sources
 * (different publishers). A chapter that fails is parked with the reason, never silently dropped.
 */
export function inclusionGate(book: Book, sources: BookSource[]): { book: Book; parked: string[] } {
  const byId = new Map(sources.map((s) => [s.id, s]));
  const parked: string[] = [];
  const modules = book.modules.map((m) => ({
    ...m,
    chapters: m.chapters.map((e) => {
      const meta = { basis: [] as string[], prerequisites: [] as string[], status: 'planned' as const, ...(e[3] ?? {}) };
      const known = meta.basis.filter((id) => byId.has(id));
      const tier1 = known.some((id) => byId.get(id)!.tier === 1);
      const publishers = new Set(known.map((id) => byId.get(id)!.publisher ?? byId.get(id)!.title));
      if (tier1 || publishers.size >= 2) return [e[0], e[1], e[2], { ...meta, basis: known }] as const;
      parked.push(e[0]);
      const reason = known.length === 0 ? 'no source in the pack supports it' : `rests on one source only (${known.join(', ')})`;
      return [e[0], e[1], e[2], { ...meta, basis: known, status: 'parked' as const, parkedReason: reason }] as const;
    }),
  }));
  return { book: { ...book, modules } as Book, parked };
}

/** Structural checks on a plan: size cap, prerequisites point backwards, numbering is consistent. */
export function checkPlan(book: Book, caps: Caps): Finding[] {
  const f: Finding[] = [];
  const all = bookChapters(book);
  if (all.length > caps.maxChaptersPerCourse) f.push(err('PLAN_TOO_LARGE', 'modules', `${all.length} chapters; the cap is ${caps.maxChaptersPerCourse}`));
  const order = new Map(all.map((c, i) => [c.number, i]));
  for (const c of all) {
    if (!c.number.startsWith(`${c.module}.`)) f.push(err('PLAN_NUMBERING', c.number, `chapter ${c.number} is listed in module ${c.module}`));
    for (const p of c.meta.prerequisites) {
      const pi = order.get(p);
      if (pi === undefined) f.push(err('PLAN_PREREQ_UNKNOWN', c.number, `prerequisite ${p} is not in the book`));
      else if (pi >= order.get(c.number)!) f.push(err('PLAN_PREREQ_ORDER', c.number, `prerequisite ${p} does not come earlier`));
    }
  }
  if (new Set(all.map((c) => c.number)).size !== all.length) f.push(err('PLAN_DUPLICATE', 'modules', 'two chapters share a number'));
  return f;
}

/** Plans a book from a brief and a source list, then applies the inclusion gate and plan checks. */
export async function planBook(brief: CourseBrief, sources: BookSource[], engine: Engine) {
  const sourceList = sources
    .map((s) => `- ${s.id} | tier ${s.tier ?? '?'} | ${s.kind} | ${s.publisher ?? ''} | ${s.title}${s.supports ? ` | covers: ${s.supports}` : ''}`)
    .join('\n');
  const prompt = `Brief
Title: ${brief.title}
Reader: ${brief.reader}
End point: ${brief.endPoint}
${brief.scope ? `Scope: ${brief.scope}\n` : ''}
At most ${engine.ledger.caps.maxChaptersPerCourse} chapters in total.

Source pack (id | tier | kind | publisher | title | covers):
${sourceList}

Reply as {"modules":[{"title","chapters":[{"title","objective","basis":[source ids],"prerequisites":["m.c"]}]}]}.`;
  const reply = await engine.json({ role: 'planner', system: PLANNER_SYSTEM, prompt }, PlannerReply, { course: brief.id });
  const draft: Book = {
    format: BOOK_FORMAT,
    id: brief.id,
    title: brief.title,
    reader: brief.reader,
    endPoint: brief.endPoint,
    modules: reply.modules.map((m, mi) => ({
      number: mi + 1,
      title: m.title,
      chapters: m.chapters.map((c, ci) => [`${mi + 1}.${ci + 1}`, c.title, c.objective, { basis: c.basis, prerequisites: c.prerequisites, status: 'planned' as const }] as const),
    })),
  } as Book;
  const gated = inclusionGate(draft, sources);
  return { book: gated.book, parked: gated.parked, findings: [...gateSources(sources), ...checkPlan(gated.book, engine.ledger.caps)] };
}
