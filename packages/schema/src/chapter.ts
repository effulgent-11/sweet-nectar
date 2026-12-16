import { z } from 'zod';

/**
 * Sweet Nectar chapter format, v1 (`sweet-nectar/chapter@1`).
 *
 * One chapter is one JSON file: `courses/<book-id>/chapters/<number>.json`.
 * This is the shape hand-written chapters and engine-generated chapters share,
 * and the shape the book player renders. See docs/adr/003-book-chapter-format-and-course-engine.md.
 *
 * Count rules from the course playbook (3 to 6 sections, exactly 3 final checks,
 * exactly one correct option, ...) are enforced here so a malformed chapter cannot parse.
 * Rules that need the whole chapter (citations resolve, check positions vary, ...) live
 * in `lintChapter` in @nectar/course-engine.
 */

export const CHAPTER_FORMAT = 'sweet-nectar/chapter@1' as const;

const Text = z.string().min(1);
const Id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'short kebab-case id');
const ChapterNumber = z.string().regex(/^\d+\.\d+$/, 'module.chapter, like 2.3');
const IsoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

// ---------- citations ----------

/** A citation is a source id, or a source id with the exact passage it rests on. */
export const CiteSchema = z.union([
  z.string().min(1),
  z.object({
    source: z.string().min(1),
    locator: z.string().min(1).optional(),
    /** Verbatim text from the source, checked against the fetched source text. */
    quote: z.string().min(8).max(400).optional(),
  }),
]);
export type Cite = z.infer<typeof CiteSchema>;
export const citeSourceId = (c: Cite): string => (typeof c === 'string' ? c : c.source);

const Cites = z.array(CiteSchema).default([]);

// ---------- checks ----------

export const CheckOptionSchema = z.object({
  text: Text,
  correct: z.boolean().optional(),
  feedback: z.string().min(12, 'feedback must be at least one full sentence'),
  misconception: z.string().optional(),
});

export const CheckSchema = z
  .object({
    id: z.string().min(1),
    question: Text,
    options: z.array(CheckOptionSchema).min(3).max(4),
  })
  .refine((c) => c.options.filter((o) => o.correct === true).length === 1, {
    message: 'exactly one option must be correct',
  });
export type Check = z.infer<typeof CheckSchema>;

// ---------- widgets ----------

const SliderInput = z.object({
  id: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/),
  label: Text,
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  value: z.number(),
});

const NumberFormat = z.enum(['usd', 'pct', 'int', 'ms', 's', 'gb', 'num', 'x']);

export const WidgetSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('distribution'),
    prompt: Text,
    tokens: z.array(Text).min(2),
    probabilities: z.array(z.number().min(0).max(1)).min(2),
    controls: z.array(z.enum(['roll', 'temperature', 'topk', 'topp', 'generate'])).default([]),
    start: z
      .object({
        temperature: z.number().min(0.1).max(2).optional(),
        topk: z.number().int().min(1).optional(),
        topp: z.number().min(0.05).max(1).optional(),
      })
      .optional(),
  }),
  z.object({
    kind: z.literal('tokenizer'),
    merges: z.array(z.tuple([Text, Text])),
    samples: z.array(Text).default([]),
    start: Text,
    pricePerMillion: z.number().positive().optional(),
  }),
  z.object({
    kind: z.literal('classify'),
    instruction: Text,
    buckets: z.array(z.object({ id: z.string().min(1), label: Text })).min(2),
    items: z.array(z.object({ text: Text, bucket: z.string().min(1), why: Text })).min(2),
  }),
  z.object({
    kind: z.literal('order'),
    instruction: Text,
    items: z.array(Text).min(3),
    why: Text,
  }),
  z.object({
    kind: z.literal('stepper'),
    nodes: z.array(Text).max(6).optional(),
    steps: z
      .array(
        z.object({
          title: Text,
          text: Text,
          active: z.array(z.number().int().min(0)).optional(),
          panel: z
            .discriminatedUnion('kind', [
              z.object({
                kind: z.literal('messages'),
                messages: z.array(
                  z.object({ role: z.enum(['system', 'user', 'assistant', 'tool']), text: Text })
                ),
              }),
              z.object({ kind: z.literal('code'), lang: z.string().min(1), code: Text }),
              z.object({ kind: z.literal('text'), text: Text }),
            ])
            .optional(),
        })
      )
      .min(2),
  }),
  z.object({
    kind: z.literal('compare'),
    label: Text,
    variants: z
      .array(
        z.object({
          name: Text,
          panes: z.array(z.object({ title: Text, text: Text, mono: z.boolean().optional() })).min(1),
          note: z.string().optional(),
        })
      )
      .min(2),
  }),
  z.object({
    kind: z.literal('calculator'),
    inputs: z.array(SliderInput).min(1),
    outputs: z.array(z.object({ label: Text, expr: Text, format: NumberFormat })).min(1),
    note: z.string().optional(),
  }),
  z.object({
    kind: z.literal('plot'),
    x: z.object({ label: Text, min: z.number(), max: z.number() }),
    y: z.object({ label: Text, min: z.number(), max: z.number(), format: NumberFormat.optional() }),
    inputs: z.array(SliderInput).default([]),
    series: z.array(z.object({ label: Text, expr: Text })).min(1),
    marker: z.object({ label: Text, x: z.number() }).optional(),
  }),
  z.object({
    kind: z.literal('scatter2d'),
    metric: z.enum(['cosine', 'euclidean']),
    points: z
      .array(z.object({ label: Text, x: z.number(), y: z.number(), group: z.string().optional() }))
      .min(3),
    query: z.object({ label: Text, x: z.number(), y: z.number() }),
    k: z.number().int().min(1),
    note: z.string().optional(),
  }),
]);
export type Widget = z.infer<typeof WidgetSchema>;
export const WIDGET_KINDS = WidgetSchema.options.map((o) => o.shape.kind.value);

// ---------- blocks ----------

export const BlockSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('p'), text: Text, cites: Cites }),
  z.object({ type: z.literal('list'), items: z.array(Text).min(2), ordered: z.boolean().default(false), cites: Cites }),
  z.object({
    type: z.literal('figure'),
    id: z.string().min(1),
    title: Text,
    widget: WidgetSchema,
    caption: z.string().optional(),
    cites: Cites,
  }),
  z.object({
    type: z.literal('table'),
    id: z.string().min(1),
    title: Text,
    columns: z.array(z.string()).min(2), // a header may be empty, e.g. above a column of row labels
    rows: z.array(z.array(z.string())).min(1),
    caption: z.string().optional(),
    cites: Cites,
  }),
  z.object({
    type: z.literal('flow'),
    title: Text,
    steps: z.array(Text).min(2).max(8),
    highlight: z.number().int().min(-1).default(-1),
    caption: z.string().optional(),
    cites: Cites,
  }),
  z.object({ type: z.literal('formula'), text: Text, label: z.string().optional(), cites: Cites }),
  z.object({
    type: z.literal('code'),
    lang: z.string().min(1),
    code: Text,
    caption: z.string().optional(),
    /** Exact expected stdout. The verifier runs the block and compares. */
    output: z.string().optional(),
    /** Set false for fragments that cannot run on their own (shell, partial snippets). */
    run: z.boolean().optional(),
    cites: Cites,
  }),
  z.object({ type: z.literal('callout'), title: Text, text: Text, cites: Cites }),
  z.object({ type: z.literal('check') }).merge(
    z.object({ id: z.string().min(1), question: Text, options: z.array(CheckOptionSchema).min(3).max(4), cites: Cites })
  ),
]);
export type Block = z.infer<typeof BlockSchema>;

// ---------- chapter ----------

export const SourceKindSchema = z.enum([
  'textbook',
  'course',
  'official-docs',
  'practitioner-guide',
  'paper',
  'standard',
  'survey',
  'blog',
]);

export const ChapterSourceSchema = z.object({
  id: z.string().min(1),
  title: Text,
  url: z.string().url().optional(),
  kind: SourceKindSchema,
  readOn: IsoDay,
  read: Text,
  supports: Text,
});
export type ChapterSource = z.infer<typeof ChapterSourceSchema>;

export const SectionSchema = z.object({
  id: Id,
  nav: z.string().min(1).refine((s) => s.trim().split(/\s+/).length <= 4, '1 to 4 words'),
  title: Text,
  blocks: z.array(BlockSchema).min(1),
  inShort: Text,
});

export const MistakeSchema = z.object({
  id: z.string().min(1),
  claim: Text,
  whyTempting: Text,
  truth: Text,
});

export const ChapterVerificationSchema = z
  .object({
    verifiedOn: IsoDay,
    claimsTraced: z.number().int().min(0),
    claimsFixed: z.number().int().min(0),
    claimsRemoved: z.number().int().min(0),
    questionsResolved: z.number().int().min(0),
    questionsFixed: z.number().int().min(0),
    figuresChecked: z.number().int().min(0),
    notes: z.array(z.string()).default([]),
    clickThrough: z
      .object({ desktop: z.enum(['pass', 'fail', 'pending']), phone: z.enum(['pass', 'fail', 'pending']) })
      .optional(),
  })
  .passthrough();

export const ChapterSchema = z.object({
  format: z.literal(CHAPTER_FORMAT),
  book: Id,
  number: ChapterNumber,
  module: z.number().int().min(1),
  title: Text,
  headline: Text,
  objective: Text,
  minutes: z.number().int().min(3).max(30),
  prerequisites: z.array(ChapterNumber).default([]),
  opener: z.object({
    lead: Text,
    body: z.array(Text).min(1),
    hook: z.object({
      question: Text,
      options: z.array(Text).min(3).max(4),
      best: z.number().int().min(0),
      resolution: Text,
    }),
  }),
  sections: z.array(SectionSchema).min(3).max(6),
  mistakes: z.array(MistakeSchema).min(2).max(4),
  explainBack: z.object({
    prompt: Text,
    modelAnswer: Text,
    mustInclude: z.array(Text).min(1),
  }),
  finalCheck: z.array(CheckSchema).length(3),
  summary: z.object({
    points: z.array(Text).min(3).max(5),
    keyTerms: z.array(z.object({ term: Text, definition: Text })).min(1),
    next: z.object({ number: ChapterNumber, title: Text, teaser: Text }).nullable(),
  }),
  sources: z.array(ChapterSourceSchema).min(1),
  invented: z.array(Text).default([]),
  reviewSeeds: z
    .array(z.object({ id: z.string().min(1), scenario: Text, expectedInvariants: z.array(Text).min(1) }))
    .min(2)
    .max(4),
  provenance: z
    .object({
      by: z.enum(['hand', 'engine']),
      model: z.string().optional(),
      costUsd: z.number().min(0).optional(),
      createdOn: IsoDay.optional(),
    })
    .optional(),
  verification: ChapterVerificationSchema.optional(),
});
export type Chapter = z.infer<typeof ChapterSchema>;
export type ChapterSection = z.infer<typeof SectionSchema>;

// ---------- book and sources files ----------

/** Planning data the engine keeps per chapter: the sources it rests on, prerequisites, status. */
export const BookChapterMetaSchema = z.object({
  /** Source ids this chapter rests on (the curriculum's source basis). */
  basis: z.array(z.string().min(1)).default([]),
  prerequisites: z.array(ChapterNumber).default([]),
  status: z.enum(['planned', 'parked', 'written', 'verified']).default('planned'),
  parkedReason: z.string().optional(),
});

/** A contents entry: [number, title, objective] with an optional fourth element of planning data. */
export const BookChapterEntrySchema = z.union([
  z.tuple([ChapterNumber, Text, Text]),
  z.tuple([ChapterNumber, Text, Text, BookChapterMetaSchema]),
]);

export const BOOK_FORMAT = 'sweet-nectar/book@1' as const;

/** `courses/<book-id>/book.json`: the book's contents. */
export const BookSchema = z
  .object({
    format: z.literal(BOOK_FORMAT),
    id: Id,
    title: Text,
    reader: Text,
    endPoint: Text,
    curriculum: z.string().optional(),
    playbook: z.string().optional(),
    modules: z
      .array(z.object({ number: z.number().int().min(1), title: Text, chapters: z.array(BookChapterEntrySchema).min(1) }))
      .min(1),
  })
  .passthrough();
export type Book = z.infer<typeof BookSchema>;
export type BookChapterEntry = z.infer<typeof BookChapterEntrySchema>;
export type BookChapterMeta = z.infer<typeof BookChapterMetaSchema>;

export interface BookChapterView {
  number: string;
  module: number;
  moduleTitle: string;
  title: string;
  objective: string;
  meta: BookChapterMeta;
}

/** Flattens the contents into one list, filling planning defaults. */
export function bookChapters(b: Book): BookChapterView[] {
  return b.modules.flatMap((m) =>
    m.chapters.map((e) => ({
      number: e[0],
      module: m.number,
      moduleTitle: m.title,
      title: e[1],
      objective: e[2],
      meta: BookChapterMetaSchema.parse(e[3] ?? {}),
    }))
  );
}

/** A book's shared source list, with the trust tier the curriculum gate uses. */
export const BookSourceSchema = ChapterSourceSchema.omit({ supports: true }).extend({
  supports: z.string().optional(),
  /** 1: the field's own standard, official docs or the original paper. 2: textbook, survey, peer-reviewed. 3: practitioner writing. */
  tier: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  publisher: z.string().optional(),
  /** Date the source itself was published or last updated, when known. */
  updated: z.string().optional(),
});
export const BookSourcesSchema = z.array(BookSourceSchema);
export type BookSource = z.infer<typeof BookSourceSchema>;

/** `courses/<book>/sources.json` as the course thread writes it: one entry per URL, with every id it goes by. */
export const SourcesFileSchema = z.object({
  format: z.literal('sweet-nectar/sources@1'),
  book: Id,
  sources: z.array(
    z.object({
      url: z.string().url(),
      title: Text,
      kind: SourceKindSchema,
      readOn: IsoDay,
      usedIn: z.array(ChapterNumber).default([]),
      ids: z.array(z.string().min(1)).min(1),
      tier: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
      publisher: z.string().optional(),
      read: z.string().optional(),
    }).passthrough()
  ),
});

/** Reads either a plain BookSource list or a sources@1 file, as one BookSource per id. */
export function parseSourcesFile(raw: unknown): BookSource[] {
  if (Array.isArray(raw)) return BookSourcesSchema.parse(raw);
  const f = SourcesFileSchema.parse(raw);
  return f.sources.flatMap((s) =>
    s.ids.map((id) => ({
      id,
      title: s.title,
      url: s.url,
      kind: s.kind,
      readOn: s.readOn,
      read: s.read ?? `used in ${s.usedIn.join(', ') || 'this book'}`,
      tier: s.tier,
      publisher: s.publisher,
    }))
  );
}
