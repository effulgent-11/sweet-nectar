/**
 * Hard cost caps. Every model call asks the ledger first; a call whose worst case would cross
 * a cap is refused before it is sent, so a run can never spend more than its caps.
 *
 * Prices are US dollars per million tokens (Anthropic first-party rates, checked 2026-12-16).
 */

export interface ModelPrice {
  inputPerM: number;
  outputPerM: number;
}

export const PRICES: Record<string, ModelPrice> = {
  'claude-opus-5-5': { inputPerM: 4, outputPerM: 20 },
  'claude-sonnet-5-5': { inputPerM: 2, outputPerM: 10 },
  'claude-haiku-5-5': { inputPerM: 0.1, outputPerM: 0.5 },
  'claude-fable-5-2': { inputPerM: 8, outputPerM: 40 },
};

export function priceOf(model: string): ModelPrice {
  const p = PRICES[model];
  if (!p) throw new Error(`No price for model "${model}". Add it to PRICES before using it, so caps stay honest.`);
  return p;
}

export function costUsd(model: string, inputTokens: number, outputTokens: number): number {
  const p = priceOf(model);
  return (inputTokens * p.inputPerM + outputTokens * p.outputPerM) / 1_000_000;
}

/** Rough token estimate for a preflight check: about 3.5 characters per token for English and JSON. */
export const estimateTokens = (text: string) => Math.ceil(text.length / 3.5);

export interface Caps {
  /** Most one chapter's writing, verification and revision may cost. */
  perChapterUsd: number;
  /** Most a whole course may cost, across every chapter and the curriculum. */
  perCourseUsd: number;
  /** Most one signed-in learner may trigger in a day through just-in-time generation. */
  perLearnerDailyUsd: number;
  /** Largest course the planner may produce. */
  maxChaptersPerCourse: number;
}

export const DEFAULT_CAPS: Caps = {
  perChapterUsd: 4,
  perCourseUsd: 150,
  perLearnerDailyUsd: 8,
  maxChaptersPerCourse: 60,
};

export class BudgetExceededError extends Error {
  constructor(
    public readonly scope: 'chapter' | 'course' | 'learner',
    public readonly wouldSpendUsd: number,
    public readonly capUsd: number
  ) {
    super(`Refused: this call could bring ${scope} spend to $${wouldSpendUsd.toFixed(2)}, over the $${capUsd.toFixed(2)} cap.`);
    this.name = 'BudgetExceededError';
  }
}

export interface LedgerEntry {
  at: string;
  role: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  usd: number;
  course: string;
  chapter?: string;
  learner?: string;
}

export interface LedgerScope {
  course: string;
  chapter?: string;
  learner?: string;
}

/** Spend record. Pass `entries` to resume from a saved ledger. */
export class CostLedger {
  readonly entries: LedgerEntry[];
  constructor(
    public readonly caps: Caps = DEFAULT_CAPS,
    entries: LedgerEntry[] = [],
    private readonly now: () => Date = () => new Date()
  ) {
    this.entries = [...entries];
  }

  spent(filter: (e: LedgerEntry) => boolean = () => true): number {
    return this.entries.filter(filter).reduce((s, e) => s + e.usd, 0);
  }

  spentOnCourse(course: string) {
    return this.spent((e) => e.course === course);
  }
  spentOnChapter(course: string, chapter: string) {
    return this.spent((e) => e.course === course && e.chapter === chapter);
  }
  spentByLearnerToday(learner: string) {
    const day = this.now().toISOString().slice(0, 10);
    return this.spent((e) => e.learner === learner && e.at.slice(0, 10) === day);
  }

  /** Throws BudgetExceededError if the worst case of this call would cross any cap in scope. */
  preflight(scope: LedgerScope, model: string, promptText: string, maxOutputTokens: number): number {
    const worst = costUsd(model, estimateTokens(promptText), maxOutputTokens);
    const course = this.spentOnCourse(scope.course) + worst;
    if (course > this.caps.perCourseUsd) throw new BudgetExceededError('course', course, this.caps.perCourseUsd);
    if (scope.chapter) {
      const ch = this.spentOnChapter(scope.course, scope.chapter) + worst;
      if (ch > this.caps.perChapterUsd) throw new BudgetExceededError('chapter', ch, this.caps.perChapterUsd);
    }
    if (scope.learner) {
      const l = this.spentByLearnerToday(scope.learner) + worst;
      if (l > this.caps.perLearnerDailyUsd) throw new BudgetExceededError('learner', l, this.caps.perLearnerDailyUsd);
    }
    return worst;
  }

  record(scope: LedgerScope, role: string, model: string, inputTokens: number, outputTokens: number): LedgerEntry {
    const e: LedgerEntry = {
      at: this.now().toISOString(),
      role,
      model,
      inputTokens,
      outputTokens,
      usd: costUsd(model, inputTokens, outputTokens),
      ...scope,
    };
    this.entries.push(e);
    return e;
  }
}
