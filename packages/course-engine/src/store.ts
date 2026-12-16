import fs from 'node:fs/promises';
import path from 'node:path';
import { BookSchema, BookSourcesSchema, ChapterSchema, type Book, type BookSource, type Chapter } from '@nectar/schema';
import type { LedgerEntry } from './budget';
import { DirSourceStore, type SourceTextStore } from './sources';
import type { VerificationReport } from './verify';

/**
 * Where a course lives. One folder per book, all plain JSON so it diffs well in git:
 *   courses/<book>/book.json, sources.json, chapters/<n>.json,
 *   drafts/<n>.json (failed verification, never shown to learners),
 *   reports/<n>.json, source-text/<id>.txt, ledger.json
 * A database can implement the same interface later.
 */
export interface CourseStore {
  book(bookId: string): Promise<Book | null>;
  saveBook(b: Book): Promise<void>;
  sources(bookId: string): Promise<BookSource[]>;
  sourceText(bookId: string): SourceTextStore;
  chapter(bookId: string, n: string): Promise<Chapter | null>;
  saveChapter(c: Chapter): Promise<void>;
  saveDraft(c: Chapter, report: VerificationReport | null): Promise<void>;
  saveReport(bookId: string, report: VerificationReport): Promise<void>;
  ledger(): Promise<LedgerEntry[]>;
  saveLedger(entries: LedgerEntry[]): Promise<void>;
}

const NUM = /^\d+\.\d+$/;
const ID = /^[a-z0-9][a-z0-9-]*$/;

export class FileCourseStore implements CourseStore {
  constructor(readonly root: string) {}

  private dir(bookId: string) {
    if (!ID.test(bookId)) throw new Error(`unsafe book id "${bookId}"`);
    return path.join(this.root, bookId);
  }
  private async readJson(file: string): Promise<unknown | null> {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8'));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw e;
    }
  }
  private async writeJson(file: string, data: unknown) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2) + '\n');
    await fs.rename(tmp, file);
  }

  async book(bookId: string) {
    const raw = await this.readJson(path.join(this.dir(bookId), 'book.json'));
    return raw ? BookSchema.parse(raw) : null;
  }
  saveBook(b: Book) {
    return this.writeJson(path.join(this.dir(b.id), 'book.json'), b);
  }
  async sources(bookId: string) {
    const raw = await this.readJson(path.join(this.dir(bookId), 'sources.json'));
    return raw ? BookSourcesSchema.parse(raw) : [];
  }
  sourceText(bookId: string) {
    return new DirSourceStore(path.join(this.dir(bookId), 'source-text'));
  }
  async chapter(bookId: string, n: string) {
    if (!NUM.test(n)) throw new Error(`bad chapter number "${n}"`);
    const raw = await this.readJson(path.join(this.dir(bookId), 'chapters', `${n}.json`));
    return raw ? ChapterSchema.parse(raw) : null;
  }
  saveChapter(c: Chapter) {
    return this.writeJson(path.join(this.dir(c.book), 'chapters', `${c.number}.json`), c);
  }
  saveDraft(c: Chapter, report: VerificationReport | null) {
    return this.writeJson(path.join(this.dir(c.book), 'drafts', `${c.number}.json`), { chapter: c, report });
  }
  saveReport(bookId: string, report: VerificationReport) {
    return this.writeJson(path.join(this.dir(bookId), 'reports', `${report.chapter}.json`), report);
  }
  async ledger() {
    return ((await this.readJson(path.join(this.root, 'ledger.json'))) as LedgerEntry[] | null) ?? [];
  }
  saveLedger(entries: LedgerEntry[]) {
    return this.writeJson(path.join(this.root, 'ledger.json'), entries);
  }
}
