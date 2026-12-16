import { bookChapters, type Chapter } from '@nectar/schema';
import type { Engine } from './llm';
import type { CourseStore } from './store';
import { produceChapter, type ProduceResult } from './writer';

/**
 * Just-in-time chapters. A chapter is written the first time a signed-in learner reaches it (or
 * the chapter before it), then cached for every later learner. The rules from the architecture review:
 *  - no anonymous generation: a learner id is required to start a write;
 *  - per-learner daily and per-course caps (enforced by the engine's ledger before every call);
 *  - one write per chapter at a time, however many learners ask at once;
 *  - a learner is never blocked on a person: they get the chapter, a "being written" state to poll,
 *    or "unavailable" with a reason, at once.
 */
export type ChapterState =
  | { state: 'ready'; chapter: Chapter }
  | { state: 'writing'; startedAt: string }
  | { state: 'unavailable'; reason: string };

export interface ServiceOptions {
  store: CourseStore;
  engine: Engine;
  today: () => string;
  /** A verified chapter used as the writer's example of the standard. */
  example?: (bookId: string) => Promise<Chapter | null>;
  /** Called when a background write finishes, for logs and alerts. */
  onDone?: (bookId: string, n: string, r: ProduceResult) => void;
}

export class ChapterService {
  private inflight = new Map<string, { startedAt: string; done: Promise<ProduceResult> }>();
  private failed = new Map<string, string>();

  constructor(private readonly o: ServiceOptions) {}

  /** Returns at once. Starts a write if the chapter is missing and the request is allowed to. */
  async get(bookId: string, n: string, learnerId: string | null): Promise<ChapterState> {
    const cached = await this.o.store.chapter(bookId, n);
    // chapters/ only ever holds hand-written chapters and engine chapters that passed verification.
    if (cached) return { state: 'ready', chapter: cached };
    const key = `${bookId}/${n}`;
    const running = this.inflight.get(key);
    if (running) return { state: 'writing', startedAt: running.startedAt };
    if (this.failed.has(key)) return { state: 'unavailable', reason: this.failed.get(key)! };

    const book = await this.o.store.book(bookId);
    const entry = book && bookChapters(book).find((c) => c.number === n);
    if (!book || !entry) return { state: 'unavailable', reason: 'No such chapter.' };
    if (entry.meta.status === 'parked') return { state: 'unavailable', reason: `This chapter is waiting for better sources: ${entry.meta.parkedReason ?? ''}`.trim() };
    if (!learnerId) return { state: 'unavailable', reason: 'Sign in to have this chapter written for you.' };

    // Another request may have started the write while this one was awaiting the store.
    const raced = this.inflight.get(key);
    if (raced) return { state: 'writing', startedAt: raced.startedAt };
    this.start(bookId, n, learnerId);
    return { state: 'writing', startedAt: this.inflight.get(key)!.startedAt };
  }

  /** Writes the next chapter ahead of the reader, so it is usually ready when they arrive. */
  async prefetchNext(bookId: string, n: string, learnerId: string): Promise<void> {
    const book = await this.o.store.book(bookId);
    if (!book) return;
    const all = bookChapters(book);
    const next = all[all.findIndex((c) => c.number === n) + 1];
    if (next && next.meta.status !== 'parked') await this.get(bookId, next.number, learnerId);
  }

  /** Resolves when a running write ends (tests and batch jobs). */
  async settle(bookId: string, n: string): Promise<ProduceResult | null> {
    return (await this.inflight.get(`${bookId}/${n}`)?.done) ?? null;
  }

  private start(bookId: string, n: string, learnerId: string) {
    const key = `${bookId}/${n}`;
    const startedAt = new Date().toISOString();
    const done = (async (): Promise<ProduceResult> => {
      try {
        const book = (await this.o.store.book(bookId))!;
        const result = await produceChapter({
          book,
          number: n,
          sources: await this.o.store.sources(bookId),
          store: this.o.store.sourceText(bookId),
          engine: this.o.engine,
          example: (await this.o.example?.(bookId)) ?? undefined,
          today: this.o.today(),
          learner: learnerId,
        });
        if (result.status === 'verified' && result.chapter) await this.o.store.saveChapter(result.chapter);
        else {
          if (result.chapter) await this.o.store.saveDraft(result.chapter, result.report);
          this.failed.set(key, result.status === 'over-budget' ? 'This chapter is over its writing budget and needs a person to look at it.' : 'This chapter did not pass its checks yet and needs a person to look at it.');
        }
        if (result.report) await this.o.store.saveReport(bookId, result.report);
        await this.o.store.saveLedger(this.o.engine.ledger.entries);
        this.o.onDone?.(bookId, n, result);
        return result;
      } catch (e) {
        this.failed.set(key, 'Writing this chapter failed. Try again later.');
        const r: ProduceResult = { status: 'needs-review', chapter: null, report: null, rounds: 0, costUsd: 0, message: (e as Error).message };
        this.o.onDone?.(bookId, n, r);
        return r;
      } finally {
        this.inflight.delete(key);
      }
    })();
    this.inflight.set(key, { startedAt, done });
  }
}
