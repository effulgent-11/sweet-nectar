import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { BOOK_FORMAT, ChapterSchema, type Book, type BookSource, type Chapter } from '@nectar/schema';
import {
  BudgetExceededError,
  ChapterService,
  CostLedger,
  DEFAULT_CAPS,
  Engine,
  FileCourseStore,
  MemorySourceStore,
  ScriptedLlm,
  checkPlan,
  costUsd,
  extractJson,
  gateSources,
  inclusionGate,
  lintChapter,
  matchQuote,
  produceChapter,
  verifyChapter,
} from './index';

const fixture = JSON.parse(fs.readFileSync(new URL('../fixtures/2.3-temperature.json', import.meta.url), 'utf8')) as Chapter;
const clone = (): Chapter => structuredClone(fixture);
const codes = (fs_: { code: string; severity: string }[], sev = 'error') => fs_.filter((f) => f.severity === sev).map((f) => f.code);

const SOURCE_TEXT = `7.4 Sampling. To generate text we sample the next token from the probability distribution the model assigns over the vocabulary.
In temperature sampling we divide the logits by a temperature parameter before the softmax. When the temperature is close to 0 the most probable word becomes even more probable, and when it is above 1 the distribution is flattened.`;

const book: Book = {
  format: BOOK_FORMAT,
  id: 'ai-engineering',
  title: 'AI Engineering',
  reader: 'A developer new to language models.',
  endPoint: 'Ship an application that uses a model.',
  modules: [
    { number: 1, title: 'Foundations', chapters: [['1.1', 'What an AI engineer does', 'Explain the job']] },
    {
      number: 2,
      title: 'How models work',
      chapters: [
        ['2.2', 'Predicting the next token', 'Describe generation as sampling'],
        ['2.3', 'Temperature', 'Predict how a temperature setting changes the output and choose one for a task', { basis: ['jm-slp3-7'], prerequisites: ['2.2'], status: 'planned' }],
        ['2.4', 'Top-k and top-p sampling', 'Choose a sampling cut-off', { basis: [], prerequisites: [], status: 'parked', parkedReason: 'one source' }],
      ],
    },
  ],
} as Book;
const sources: BookSource[] = [{ id: 'jm-slp3-7', title: 'Jurafsky and Martin, SLP3, chapter 7', kind: 'textbook', readOn: '2026-12-16', read: 'section 7.4', tier: 2 }];

const solverAgrees = () => (req: { prompt: string }) => {
  const answers: { id: string; chosen: number; otherDefensible: number[]; reasoning: string }[] = [];
  // The solver sees no answer key, so the test derives the keyed answers from the fixture.
  const c = fixture;
  c.sections.forEach((s, si) =>
    s.blocks.forEach((b, bi) => {
      if (b.type === 'check') answers.push({ id: `s${si}b${bi}`, chosen: b.options.findIndex((o) => o.correct), otherDefensible: [], reasoning: 'It follows from the section.' });
    })
  );
  c.finalCheck.forEach((q, i) => answers.push({ id: `f${i}`, chosen: q.options.findIndex((o) => o.correct), otherDefensible: [], reasoning: 'Applies the idea.' }));
  expect(req.prompt).not.toContain('"correct"');
  return JSON.stringify({ answers });
};
const auditorAllSupported = (req: { prompt: string }) => {
  const ns = [...req.prompt.matchAll(/### Passage (\d+)/g)].map((m) => Number(m[1]));
  return '```json\n' + JSON.stringify({ passages: ns.map((n) => ({ n, claims: [{ claim: 'x', verdict: 'supported' }] })) }) + '\n```';
};

describe('cost caps', () => {
  it('prices calls and refuses one whose worst case crosses a cap', () => {
    expect(costUsd('claude-opus-5-5', 1_000_000, 100_000)).toBeCloseTo(6, 10);
    const ledger = new CostLedger({ ...DEFAULT_CAPS, perChapterUsd: 1 });
    ledger.record({ course: 'c', chapter: '1.1' }, 'writer', 'claude-opus-5-5', 50_000, 30_000); // $0.80
    expect(() => ledger.preflight({ course: 'c', chapter: '1.1' }, 'claude-opus-5-5', 'short', 16_000)).toThrow(BudgetExceededError);
    expect(() => ledger.preflight({ course: 'c', chapter: '1.2' }, 'claude-opus-5-5', 'short', 16_000)).not.toThrow();
    expect(() => ledger.preflight({ course: 'c' }, 'gpt-x', 'short', 10)).toThrow(/No price/);
  });

  it('caps one learner per day', () => {
    const ledger = new CostLedger({ ...DEFAULT_CAPS, perLearnerDailyUsd: 0.5 });
    ledger.record({ course: 'c', chapter: '1.1', learner: 'u1' }, 'writer', 'claude-opus-5-5', 10_000, 20_000); // $0.44
    expect(() => ledger.preflight({ course: 'c', chapter: '1.2', learner: 'u1' }, 'claude-opus-5-5', 'x', 8000)).toThrow(/learner/);
    expect(() => ledger.preflight({ course: 'c', chapter: '1.2', learner: 'u2' }, 'claude-opus-5-5', 'x', 8000)).not.toThrow();
  });
});

describe('model output handling', () => {
  it('extracts JSON from fences and prose', () => {
    expect(extractJson('Here it is:\n```json\n{"a": [1, "}"]}\n```')).toEqual({ a: [1, '}'] });
    expect(extractJson('ok {"b": {"c": 2}} done')).toEqual({ b: { c: 2 } });
    expect(() => extractJson('no json')).toThrow();
  });

  it('sends schema errors back and accepts the repaired reply, recording every call', async () => {
    const llm = new ScriptedLlm({ solver: ['{"answers": "nope"}', '{"answers": []}'] });
    const engine = new Engine(llm, new CostLedger());
    const { z } = await import('zod');
    const out = await engine.json({ role: 'solver', system: 's', prompt: 'p' }, z.object({ answers: z.array(z.string()) }), { course: 'c' });
    expect(out).toEqual({ answers: [] });
    expect(llm.calls[1]!.prompt).toContain('answers: Expected array');
    expect(engine.ledger.entries).toHaveLength(2);
  });
});

describe('deterministic chapter checks', () => {
  it('the hand-written 2.3 passes with no errors', () => {
    const r = lintChapter(fixture);
    expect(codes(r.findings)).toEqual([]);
    expect(r.widgetFacts.length).toBe(2);
    expect(r.widgetFacts[1]!.facts.join('\n')).toContain('At temperature 0.2: dog 89.3%');
  });

  it('catches broken structure, citations and widgets', () => {
    const c = clone();
    c.sections[0]!.blocks.push({ type: 'p', text: 'Models are trained on <b>text</b>. Let’s dive in.', cites: ['nobody-2025'] });
    const fig = c.sections.flatMap((s) => s.blocks).find((b) => b.type === 'figure')!;
    if (fig.type === 'figure' && fig.widget.kind === 'distribution') fig.widget.probabilities = [0.5, 0.3, 0.1, 0.05, 0.2];
    c.sections[1]!.blocks.push({
      type: 'figure',
      id: 'cost',
      title: 'Cost',
      cites: [],
      widget: { kind: 'calculator', inputs: [{ id: 'n', label: 'Tokens', min: 0, max: 10, step: 1, value: 5 }], outputs: [{ label: 'Cost', expr: 'n * price', format: 'usd' }] },
    });
    const f = lintChapter(c).findings;
    expect(codes(f)).toEqual(expect.arrayContaining(['CITE_UNKNOWN', 'MARKUP_HTML', 'EDITORIAL_BANNED_CLICHE', 'WIDGET_DISTRIBUTION_SUM', 'WIDGET_EXPR_UNKNOWN_INPUT']));
  });

  it('rejects a check with two correct answers and a final check with two questions', () => {
    const c = clone() as unknown as { finalCheck: unknown[] };
    c.finalCheck.pop();
    expect(lintChapter(c).findings.some((f) => f.code === 'SCHEMA' && f.at === 'finalCheck')).toBe(true);
    const d = clone();
    const q = d.sections.flatMap((s) => s.blocks).find((b) => b.type === 'check')!;
    if (q.type === 'check') q.options.forEach((o) => (o.correct = true));
    expect(codes(lintChapter(d).findings)).toContain('CHECK_CORRECT_COUNT');
  });

  it('matches quotes word for word, tolerates line breaks and curly quotes, and flags invented ones', () => {
    expect(matchQuote('we divide the logits by a temperature parameter', SOURCE_TEXT)).toBe('exact');
    expect(matchQuote('When the temperature is close to 0 the most probable word becomes even more probable', SOURCE_TEXT.replace('close to', 'close\nto'))).toBe('exact');
    expect(matchQuote('when it is above 1 the distribution is flattened out', SOURCE_TEXT)).toBe('close');
    expect(matchQuote('temperature makes the model more creative', SOURCE_TEXT)).toBe('missing');
  });

  it('runs code blocks in the sandbox and compares their output', async () => {
    const c = clone();
    c.sections[1]!.blocks.push({ type: 'code', lang: 'python', code: 'print(round(0.46 ** 2, 4))', output: '0.2116', cites: [] });
    c.sections[2]!.blocks.push({ type: 'code', lang: 'python', code: 'print(1 + 1)', output: '3', cites: [] });
    const store = new MemorySourceStore();
    c.sections[0]!.blocks[0] = { type: 'p', text: (c.sections[0]!.blocks[0] as { text: string }).text, cites: [{ source: 'jm-slp3-7', locator: '7.4', quote: 'the model is always right about temperature' }] };
    await store.put({ id: 'jm-slp3-7', text: SOURCE_TEXT, fetchedOn: '2026-12-16' });
    const { report } = await verifyChapter(c, { sources: store });
    expect(codes(report.findings)).toEqual(['QUOTE_NOT_FOUND', 'CODE_OUTPUT_MISMATCH']);
    expect(report.counts.codeBlocksRun).toBe(2);
    expect(report.passed).toBe(false);
  }, 60_000);
});

describe('model checks', () => {
  it('flags a keyed answer an independent solver disagrees with, and an unsupported claim', async () => {
    const llm = new ScriptedLlm({
      solver: [
        (req) => {
          const r = JSON.parse(solverAgrees()(req)) as { answers: { chosen: number }[] };
          r.answers[0]!.chosen = (r.answers[0]!.chosen + 1) % 3;
          return JSON.stringify(r);
        },
      ],
      auditor: [
        (req) => {
          const r = JSON.parse(extractJson(auditorAllSupported(req)) === null ? '{}' : JSON.stringify(extractJson(auditorAllSupported(req)))) as { passages: { claims: { verdict: string; problem?: string }[] }[] };
          r.passages[2]!.claims = [{ claim: 'a claim', verdict: 'unsupported', problem: 'the source says nothing about this' } as never];
          return JSON.stringify(r);
        },
      ],
    });
    const engine = new Engine(llm, new CostLedger());
    const { report } = await verifyChapter(fixture, { engine, runCode: false });
    expect(codes(report.findings).sort()).toEqual(['CLAIM_UNSUPPORTED', 'RESOLVE_MISMATCH']);
    expect(report.ranModelChecks).toBe(true);
    expect(llm.calls.map((c) => c.role)).toEqual(['solver', 'auditor']);
  });
});

describe('write, verify, revise', () => {
  const ctx = async (llm: ScriptedLlm, ledger = new CostLedger()) => {
    const store = new MemorySourceStore();
    await store.put({ id: 'jm-slp3-7', text: SOURCE_TEXT, fetchedOn: '2026-12-16' });
    return { book, number: '2.3', sources, store, engine: new Engine(llm, ledger), today: '2026-12-16', formatSpec: 'FORMAT SPEC' };
  };

  it('revises a draft that fails verification, then stamps the verified chapter', async () => {
    const draft = clone();
    // The writer's first draft keys the wrong answer on the first quick check.
    const q = draft.sections.flatMap((s) => s.blocks).find((b) => b.type === 'check')!;
    if (q.type === 'check') {
      const i = q.options.findIndex((o) => o.correct);
      q.options[i]!.correct = undefined;
      q.options[(i + 1) % q.options.length]!.correct = true;
    }
    const llm = new ScriptedLlm({
      writer: [JSON.stringify(draft)],
      solver: [solverAgrees(), solverAgrees()],
      auditor: [auditorAllSupported, auditorAllSupported],
      reviser: [(req) => (expect(req.prompt).toContain('RESOLVE_MISMATCH'), JSON.stringify(fixture))],
    });
    const r = await produceChapter(await ctx(llm));
    expect(r.status).toBe('verified');
    expect(r.rounds).toBe(1);
    expect(r.chapter!.verification!.questionsFixed).toBe(1);
    expect(r.chapter!.provenance!.by).toBe('engine');
    expect(r.chapter!.sources[0]!.readOn).toBe('2026-12-16');
    expect(ChapterSchema.safeParse(r.chapter).success).toBe(true);
    expect(llm.calls[0]!.prompt).toContain('FORMAT SPEC');
    expect(llm.calls[0]!.prompt).toContain('temperature parameter'); // the source passage reached the writer
    expect(r.costUsd).toBeGreaterThan(0);
  }, 60_000);

  it('stops at the chapter cap instead of spending past it', async () => {
    const llm = new ScriptedLlm({ writer: [JSON.stringify(fixture)] });
    const r = await produceChapter(await ctx(llm, new CostLedger({ ...DEFAULT_CAPS, perChapterUsd: 0.5 })));
    expect(r.status).toBe('over-budget');
    expect(llm.calls).toHaveLength(0);
  });

  it('refuses to write a parked chapter', async () => {
    const c = await ctx(new ScriptedLlm({}));
    await expect(produceChapter({ ...c, number: '2.4' })).rejects.toThrow(/parked/);
  });
});

describe('just-in-time service', () => {
  it('needs a signed-in learner, writes once for concurrent readers, then serves the cache', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nectar-svc-'));
    const store = new FileCourseStore(root);
    await store.saveBook(book);
    fs.writeFileSync(path.join(root, 'ai-engineering', 'sources.json'), JSON.stringify(sources));
    await store.sourceText('ai-engineering').put({ id: 'jm-slp3-7', text: SOURCE_TEXT, fetchedOn: '2026-12-16' });
    const llm = new ScriptedLlm({ writer: [JSON.stringify(fixture)], solver: [solverAgrees()], auditor: [auditorAllSupported] });
    const svc = new ChapterService({ store, engine: new Engine(llm, new CostLedger()), today: () => '2026-12-16' });

    expect((await svc.get('ai-engineering', '2.3', null)).state).toBe('unavailable');
    expect((await svc.get('ai-engineering', '2.4', 'u1')).state).toBe('unavailable'); // parked
    const [a, b] = await Promise.all([svc.get('ai-engineering', '2.3', 'u1'), svc.get('ai-engineering', '2.3', 'u2')]);
    expect([a.state, b.state]).toEqual(['writing', 'writing']);
    const done = await svc.settle('ai-engineering', '2.3');
    expect(done!.status).toBe('verified');
    const again = await svc.get('ai-engineering', '2.3', null);
    expect(again.state).toBe('ready');
    expect(llm.calls.filter((c) => c.role === 'writer')).toHaveLength(1);
    expect((await store.ledger()).length).toBe(3);
    expect(fs.existsSync(path.join(root, 'ai-engineering', 'reports', '2.3.json'))).toBe(true);
  }, 60_000);
});

describe('curriculum gates', () => {
  const pack: BookSource[] = [
    { id: 'a', title: 'A', kind: 'official-docs', readOn: '2026-12-16', read: 'all', tier: 1, publisher: 'Anthropic' },
    { id: 'b', title: 'B', kind: 'textbook', readOn: '2026-12-16', read: 'all', tier: 2, publisher: 'O’Reilly' },
    { id: 'c', title: 'C', kind: 'paper', readOn: '2026-12-16', read: 'all', tier: 2, publisher: 'arXiv' },
    { id: 'd', title: 'D', kind: 'blog', readOn: '2026-12-16', read: 'all', tier: 3, publisher: 'D' },
  ];
  it('parks single-source chapters and keeps tier 1 or two-publisher ones', () => {
    const b = {
      ...book,
      modules: [
        {
          number: 1,
          title: 'M',
          chapters: [
            ['1.1', 'One', 'Do one', { basis: ['a'] }],
            ['1.2', 'Two', 'Do two', { basis: ['b', 'c'] }],
            ['1.3', 'Three', 'Do three', { basis: ['b'] }],
            ['1.4', 'Four', 'Do four', { basis: ['zzz'] }],
          ],
        },
      ],
    } as Book;
    const g = inclusionGate(b, pack);
    expect(g.parked).toEqual(['1.3', '1.4']);
    expect(gateSources(pack).map((f) => f.code)).toEqual(['SOURCES_TOO_FEW']);
  });
  it('rejects prerequisites that point forward and plans over the size cap', () => {
    const b = { ...book, modules: [{ number: 1, title: 'M', chapters: [['1.1', 'One', 'Do one', { prerequisites: ['1.2'] }], ['1.2', 'Two', 'Do two']] }] } as Book;
    expect(checkPlan(b, DEFAULT_CAPS).map((f) => f.code)).toEqual(['PLAN_PREREQ_ORDER']);
    expect(checkPlan(b, { ...DEFAULT_CAPS, maxChaptersPerCourse: 1 }).map((f) => f.code)).toContain('PLAN_TOO_LARGE');
  });
});

describe('sources file', () => {
  it('reads a sources@1 file as one source per id and downloads each URL once', async () => {
    const { parseSourcesFile } = await import('@nectar/schema');
    const { fillSourceStore } = await import('./sources');
    const list = parseSourcesFile({
      format: 'sweet-nectar/sources@1',
      book: 'ai-engineering',
      sources: [{ url: 'https://example.com/a', title: 'A', kind: 'official-docs', readOn: '2026-12-16', usedIn: ['2.1'], ids: ['a', 'a2'] }],
    });
    expect(list.map((s) => s.id)).toEqual(['a', 'a2']);
    let calls = 0;
    const fakeFetch = (async () => {
      calls++;
      return new Response('<html><body><p>Hello &amp; welcome</p><script>x()</script></body></html>', { headers: { 'content-type': 'text/html' } });
    }) as unknown as typeof fetch;
    const store = new MemorySourceStore();
    expect(await fillSourceStore(list, store, '2026-12-16', fakeFetch)).toEqual([]);
    expect(calls).toBe(1);
    expect((await store.get('a2'))!.text).toBe('Hello & welcome');
  });
});

describe('cites on any block', () => {
  it('counts a source cited only on a code block as used', () => {
    const c = clone();
    c.sources.push({ id: 'sdk-docs', title: 'SDK docs', kind: 'official-docs', readOn: '2026-12-16', read: 'all', supports: 'the request shape' });
    c.sections[1]!.blocks.push({ type: 'code', lang: 'python', code: 'client.messages.create()', run: false, cites: ['sdk-docs'] });
    const f = lintChapter(c).findings;
    expect(f.map((x) => x.code)).not.toContain('SOURCE_UNUSED');
  });
});
