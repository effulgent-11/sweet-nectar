'use client';

import React, { useEffect, useMemo, useState } from 'react';

/* ============================================================================
 * 1. EncodingGoldilocksExplorer — Simultaneous 3-Strategy N×N SVG Comparator
 * ============================================================================ */

export interface EncodingGoldilocksExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

type GoldilocksKey = 'char' | 'word' | 'subword';

interface GoldilocksPiece {
  text: string;
  unk?: boolean;
}

interface GoldilocksStrategy {
  id: GoldilocksKey;
  shortLabel: string;
  title: string;
  vocabSize: string;
  statusTag: string;
  tone: 'spark' | 'error' | 'primary';
  pieces: readonly GoldilocksPiece[];
  verdict: string;
}

const GOLDILOCKS_SENTENCE = 'Refund policy: $49.99 within 30 days!';

const GOLDILOCKS_STRATEGIES: readonly GoldilocksStrategy[] = [
  {
    id: 'char',
    shortLabel: '1. Single Bytes (UTF-8)',
    title: 'Single Bytes (UTF-8)',
    vocabSize: '256 entries',
    statusTag: 'Quadratic blow-up',
    tone: 'spark',
    pieces: Array.from(GOLDILOCKS_SENTENCE).map((ch) => ({ text: ch })),
    verdict:
      'Tiny vocabulary (256 UTF-8 bytes) with zero unknown symbols, but spelling every byte stretches a short sentence into 37 tokens—creating 1,369 pairwise comparisons (11.3× more than subwords).',
  },
  {
    id: 'word',
    shortLabel: '2. Whole Words',
    title: 'Whole Words',
    vocabSize: '2,000,000+ entries',
    statusTag: '3 [UNK] failures',
    tone: 'error',
    pieces: [
      { text: 'Refund' },
      { text: 'policy:', unk: true },
      { text: '$49.99', unk: true },
      { text: 'within' },
      { text: '30' },
      { text: 'days!', unk: true },
    ],
    verdict:
      'Short sequences, brittle vocabulary: prices ($49.99), words fused to punctuation (policy:, days!), typos, and order IDs collapse into [UNK] ("Unknown word"), erasing crucial facts before the model even reads them.',
  },
  {
    id: 'subword',
    shortLabel: '3. Subwords',
    title: 'Subwords',
    vocabSize: '~100k entries',
    statusTag: 'Goldilocks winner',
    tone: 'primary',
    pieces: [
      { text: 'Refund' },
      { text: ' policy' },
      { text: ':' },
      { text: ' $' },
      { text: '49' },
      { text: '.' },
      { text: '99' },
      { text: ' within' },
      { text: ' 30' },
      { text: ' days' },
      { text: '!' },
    ],
    verdict:
      'Common words stay whole while prices, digits, and punctuation split cleanly into reusable pieces—keeping sequences compact (121 pairs) with zero [UNK] failures.',
  },
];

function PairwiseMatrixSvg({ strategy }: { strategy: GoldilocksStrategy }) {
  const n = strategy.pieces.length;
  const pad = 10;
  const size = 100;
  const cell = size / n;

  // Build efficient single SVG path for dense 37x37 byte grid
  const charGridPath = useMemo(() => {
    if (strategy.id !== 'char') return '';
    const cmds: string[] = [];
    for (let i = 0; i <= n; i++) {
      const pos = (pad + i * cell).toFixed(2);
      cmds.push(`M ${pos} ${pad} V ${pad + size}`);
      cmds.push(`M ${pad} ${pos} H ${pad + size}`);
    }
    return cmds.join(' ');
  }, [strategy.id, n, cell]);

  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label={`${strategy.title}: ${n} by ${n} pairwise comparison grid (${n * n} total pairs)`}
      style={{ width: '100%', maxWidth: 136, height: 'auto', display: 'block', margin: '0 auto' }}
    >
      {strategy.id === 'char' && (
        <g>
          <rect
            x={pad}
            y={pad}
            width={size}
            height={size}
            fill="var(--spark-soft)"
            stroke="var(--accent-spark)"
            strokeWidth="1.5"
          />
          <path
            d={charGridPath}
            fill="none"
            stroke="var(--accent-spark)"
            strokeWidth="0.55"
            strokeOpacity="0.6"
          />
          {/* Highlighted diagonal illustrating self-token spine across 37 tokens */}
          <line
            x1={pad}
            y1={pad}
            x2={pad + size}
            y2={pad + size}
            stroke="var(--accent-spark)"
            strokeWidth="1.8"
          />
        </g>
      )}

      {strategy.id === 'word' && (
        <g>
          {strategy.pieces.map((rowPiece, r) =>
            strategy.pieces.map((colPiece, c) => {
              const broken = Boolean(rowPiece.unk || colPiece.unk);
              const isDiagUnk = r === c && Boolean(rowPiece.unk);
              const x = pad + c * cell;
              const y = pad + r * cell;
              return (
                <g key={`w-${r}-${c}`}>
                  <rect
                    x={x}
                    y={y}
                    width={cell}
                    height={cell}
                    fill={
                      isDiagUnk
                        ? 'var(--semantic-error)'
                        : broken
                          ? 'var(--semantic-error-soft)'
                          : 'var(--bg-subtle)'
                    }
                    stroke={broken ? 'var(--semantic-error)' : 'var(--glass-strong)'}
                    strokeWidth={broken ? '1.1' : '0.8'}
                  />
                  {isDiagUnk && (
                    <path
                      d={`M ${x + 3.5} ${y + 3.5} L ${x + cell - 3.5} ${y + cell - 3.5} M ${x + cell - 3.5} ${y + 3.5} L ${x + 3.5} ${y + cell - 3.5}`}
                      stroke="var(--accent-on-primary)"
                      strokeWidth="1.8"
                    />
                  )}
                </g>
              );
            })
          )}
          <rect
            x={pad}
            y={pad}
            width={size}
            height={size}
            fill="none"
            stroke="var(--semantic-error)"
            strokeWidth="1.4"
          />
        </g>
      )}

      {strategy.id === 'subword' && (
        <g>
          {strategy.pieces.map((_rp, r) =>
            strategy.pieces.map((_cp, c) => {
              const isDiag = r === c;
              return (
                <rect
                  key={`s-${r}-${c}`}
                  x={pad + c * cell}
                  y={pad + r * cell}
                  width={cell}
                  height={cell}
                  fill={isDiag ? 'var(--accent-primary)' : 'var(--accent-soft)'}
                  fillOpacity={isDiag ? 0.35 : 1}
                  stroke="var(--accent-primary)"
                  strokeWidth="0.65"
                  strokeOpacity="0.55"
                />
              );
            })
          )}
          <rect
            x={pad}
            y={pad}
            width={size}
            height={size}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="1.6"
          />
        </g>
      )}
    </svg>
  );
}

export function EncodingGoldilocksExplorer({
  title,
  onStateChange,
}: EncodingGoldilocksExplorerProps) {
  const [selectedId, setSelectedId] = useState<GoldilocksKey>('subword');

  const subwordStrategy = GOLDILOCKS_STRATEGIES.find((s) => s.id === 'subword')!;
  const subwordPairs = subwordStrategy.pieces.length * subwordStrategy.pieces.length;
  const activeStrategy =
    GOLDILOCKS_STRATEGIES.find((s) => s.id === selectedId) ?? subwordStrategy;
  const activeCount = activeStrategy.pieces.length;
  const activePairs = activeCount * activeCount;
  const activeUnks = activeStrategy.pieces.filter((p) => p.unk).length;

  useEffect(() => {
    onStateChange?.(
      `Encoding Goldilocks: ${activeStrategy.title} -> ${activeCount} tokens (${activeCount}x${activeCount}=${activePairs} pairs, ${activeUnks} [UNK])`
    );
  }, [activeStrategy.title, activeCount, activePairs, activeUnks, onStateChange]);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">
            Simultaneous Trade-Off · Same sentence, 3 encoding strategies
          </div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <span className="sn-pill-accent sn-mono">
          {Array.from(GOLDILOCKS_SENTENCE).length} bytes exact
        </span>
      </div>

      {/* Exact shared sentence banner */}
      <div className="sn-sentence-stage" style={{ marginBottom: 14, padding: '10px 14px' }}>
        <div className="sn-sentence-meta sn-mono" style={{ marginBottom: 4 }}>
          <span>IDENTICAL INPUT SENTENCE ACROSS ALL 3 STRATEGIES</span>
          <span>Click any card to inspect tokens</span>
        </div>
        <div className="sn-sentence-text sn-mono" style={{ fontSize: 15 }}>
          “{GOLDILOCKS_SENTENCE}”
        </div>
      </div>

      {/* Simultaneous 3-Card Comparison with Proportional N x N SVG Grids */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 12,
          marginBottom: 14,
        }}
        role="group"
        aria-label="Compare single-byte, whole-word, and subword encoding strategies"
      >
        {GOLDILOCKS_STRATEGIES.map((s) => {
          const n = s.pieces.length;
          const pairs = n * n;
          const unks = s.pieces.filter((p) => p.unk).length;
          const isSelected = s.id === selectedId;
          const ratioVsSubword = (pairs / subwordPairs).toFixed(1);
          const accentColor =
            s.tone === 'error'
              ? 'var(--semantic-error)'
              : s.tone === 'spark'
                ? 'var(--accent-spark)'
                : 'var(--accent-primary)';
          const softBg =
            s.tone === 'error'
              ? 'var(--semantic-error-soft)'
              : s.tone === 'spark'
                ? 'var(--spark-soft)'
                : 'var(--accent-soft)';

          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedId(s.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                padding: '12px 12px',
                borderRadius: 11,
                border: isSelected
                  ? `2px solid ${accentColor}`
                  : '1px solid var(--glass-strong)',
                background: 'var(--bg-surface)',
                boxShadow: isSelected ? 'var(--shadow-panel)' : 'none',
                textAlign: 'left',
                cursor: 'pointer',
                color: 'var(--ink-primary)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ink-heading)' }}>
                  {s.shortLabel}
                </span>
                <span
                  className="sn-mono"
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: 999,
                    background: softBg,
                    color: accentColor,
                  }}
                >
                  {n} tokens
                </span>
              </div>

              <PairwiseMatrixSvg strategy={s} />

              <div
                className="sn-mono"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                  fontSize: 12,
                  color: 'var(--ink-primary)',
                }}
              >
                <span style={{ fontWeight: 700, color: accentColor }}>
                  {n}×{n} = {pairs.toLocaleString()} pairs
                  {s.id === 'char'
                    ? ` (${ratioVsSubword}× subwords)`
                    : s.id === 'subword'
                      ? ' (1.0× base)'
                      : ''}
                </span>
                <span style={{ color: 'var(--ink-secondary)' }}>
                  Vocab: {s.vocabSize}
                </span>
                <span
                  style={{
                    fontWeight: 650,
                    color: unks > 0 ? 'var(--semantic-error)' : 'var(--semantic-success)',
                  }}
                >
                  {unks > 0 ? `${unks} [UNK] unknown words!` : '0 [UNK] failures'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Strategy Full Token Stream Inspector */}
      <div className="sn-inspector-card" style={{ marginBottom: 0 }}>
        <div className="sn-inspector-top">
          <strong>
            Inspecting: {activeStrategy.title} ({activeCount} tokens · {activePairs.toLocaleString()}{' '}
            pairs)
          </strong>
          <span
            className="sn-mono"
            style={{
              fontSize: 12,
              fontWeight: 700,
              padding: '3px 9px',
              borderRadius: 6,
              background:
                activeUnks > 0 ? 'var(--semantic-error-soft)' : 'var(--semantic-success-soft)',
              color: activeUnks > 0 ? 'var(--semantic-error)' : 'var(--semantic-success)',
            }}
          >
            {activeUnks > 0 ? `${activeUnks} broken [UNK] tokens` : 'All text preserved (0 [UNK])'}
          </span>
        </div>

        <div className="sn-token-stream" style={{ marginBottom: 10 }}>
          {activeStrategy.pieces.map((p, idx) => {
            const display = p.text === ' ' ? '␣' : p.text.replace(/ /g, '␣');
            if (p.unk) {
              return (
                <span
                  key={`${p.text}-${idx}`}
                  className="sn-bpe-chip sn-mono"
                  title="Unknown word — missing from whole-word vocabulary"
                  style={{
                    background: 'var(--semantic-error-soft)',
                    borderColor: 'var(--semantic-error)',
                    color: 'var(--semantic-error)',
                  }}
                >
                  <span className="sn-bpe-piece">[UNK: {display}]</span>
                </span>
              );
            }
            const toneClass = `is-tone-${stableTextHash(p.text) % 3}`;
            return (
              <span key={`${p.text}-${idx}`} className={`sn-bpe-chip sn-mono ${toneClass}`}>
                <span className="sn-bpe-piece">{display}</span>
              </span>
            );
          })}
        </div>

        <p className="sn-inspector-why" style={{ margin: 0 }}>
          {activeStrategy.verdict}
        </p>
      </div>
    </figure>
  );
}

/* ============================================================================
 * 2. BpeTokenizerExplorer — Authentic 4-Step Pair Fuser + Live X-Ray Tokenizer
 * ============================================================================ */

export interface BpeTokenizerExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

function stableTextHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// ---------- Part A: Authentic Left-to-Right Pair-Only BPE Engine ----------

const INITIAL_BPE_WORDS: readonly (readonly string[])[] = [
  ['l', 'o', 'w'],
  ['l', 'o', 'w', 'e', 'r'],
  ['l', 'o', 'w', 'e', 's', 't'],
  ['n', 'e', 'w', 'e', 's', 't'],
];

interface BpeMergeRule {
  left: string;
  right: string;
  merged: string;
  id: number;
  note: string;
}

const BPE_MERGE_RULES: readonly BpeMergeRule[] = [
  {
    left: 'l',
    right: 'o',
    merged: 'lo',
    id: 256,
    note: 'Three pairs tied at 3×: (l, o), (o, w), and (w, e). Alphabetical tie-breaking selects (l, o) → new token "lo" (#256), cutting 20 → 17 tokens.',
  },
  {
    left: 'lo',
    right: 'w',
    merged: 'low',
    id: 257,
    note: 'Two pairs tied at 3×: (lo, w) and (w, e). Alphabetical tie-breaking selects (lo, w) → complete root word "low" (#257), cutting 17 → 14 tokens.',
  },
  {
    left: 'e',
    right: 's',
    merged: 'es',
    id: 258,
    note: 'Three pairs tied at 2×: (e, s), (low, e), and (s, t). Alphabetical tie-breaking selects (e, s) across "lowest" and "newest" → "es" (#258), cutting 14 → 12 tokens.',
  },
  {
    left: 'es',
    right: 't',
    merged: 'est',
    id: 259,
    note: 'Sole repeating pair (es, t) at 2× fuses into reusable suffix "est" (#259), cutting 12 → 10 tokens. Every remaining pair occurs only 1×—so "er" and "new" do NOT merge!',
  },
];

function applyPairMergeToWords(
  words: readonly (readonly string[])[],
  left: string,
  right: string
): string[][] {
  const fused = left + right;
  return words.map((word) => {
    const next: string[] = [];
    let i = 0;
    while (i < word.length) {
      if (i + 1 < word.length && word[i] === left && word[i + 1] === right) {
        next.push(fused);
        i += 2;
      } else {
        next.push(word[i]!);
        i += 1;
      }
    }
    return next;
  });
}

function countAdjacentPairsInWords(
  words: readonly (readonly string[])[]
): { left: string; right: string; key: string; count: number }[] {
  const counts = new Map<string, { left: string; right: string; count: number }>();
  for (const word of words) {
    for (let i = 0; i < word.length - 1; i++) {
      const left = word[i]!;
      const right = word[i + 1]!;
      const key = `${left}\u0000${right}`;
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { left, right, count: 1 });
      }
    }
  }
  return Array.from(counts.entries())
    .map(([key, v]) => ({ key, ...v }))
    .sort((a, b) => b.count - a.count);
}

// Persistent identity color styles for Part A tokens (ZERO flickering across merges!)
const LEARNED_TOKEN_STYLE: Record<
  string,
  { id: number; bg: string; border: string; accent: string }
> = {
  lo: {
    id: 256,
    bg: 'var(--cobalt-soft)',
    border: 'var(--accent-cobalt)',
    accent: 'var(--accent-cobalt)',
  },
  low: {
    id: 257,
    bg: 'var(--accent-soft)',
    border: 'var(--accent-primary)',
    accent: 'var(--accent-primary)',
  },
  es: {
    id: 258,
    bg: 'var(--spark-soft)',
    border: 'var(--accent-spark)',
    accent: 'var(--accent-spark)',
  },
  est: {
    id: 259,
    bg: 'var(--semantic-warning-soft)',
    border: 'var(--semantic-warning)',
    accent: 'var(--semantic-warning)',
  },
};

// ---------- Part B: Expanded ~280-Entry Subword Vocab + UTF-8 Byte Fallback ----------

const PINNED_TOKEN_IDS: Record<string, number> = {
  str: 496,
  aw: 675,
  berry: 15717,
  un: 359,
  believ: 41182,
  able: 481,
};

// Punctuation & structural code/JSON pieces
const STRUCTURAL_VOCAB: readonly string[] = [
  '{"',
  '"}',
  '": "',
  '": ',
  '", "',
  ', "',
  '":',
  '):',
  ' <=',
  ' >=',
  ' ==',
  ' !=',
  ' ->',
  '+=',
  '-=',
  '<=',
  '>=',
  '==',
  '!=',
  '->',
  ': ',
  ', ',
  '. ',
  '(',
  ')',
  '{',
  '}',
  '[',
  ']',
  '"',
  "'",
  ':',
  ';',
  ',',
  '.',
  '_',
  '-',
  '+',
  '=',
  '/',
  '?',
  '!',
  '$',
  '%',
  '#',
  '@',
  ' ',
];

// Common whole English, Python, business, and AI engineering words
// (Deliberately excludes "strawberry", "straw", "unbelievable" so iconic subword splits remain authentic!)
const BASE_WORDS: readonly string[] = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'it', 'for', 'not', 'on', 'with',
  'as', 'you', 'do', 'at', 'this', 'but', 'by', 'from', 'they', 'we', 'or', 'an', 'will', 'my',
  'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get',
  'which', 'go', 'me', 'when', 'make', 'can', 'like', 'time', 'no', 'just', 'know', 'take', 'into',
  'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than', 'then', 'now', 'look',
  'only', 'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two', 'how', 'our',
  'work', 'first', 'well', 'way', 'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day',
  'most', 'us', 'is', 'are', 'was', 'were', 'has', 'had', 'been', 'does', 'did', 'should', 'may',
  'hello', 'world', 'please', 'thank', 'thanks', 'yes', 'help', 'question', 'answer', 'message',
  'refund', 'annual', 'monthly', 'policy', 'policies', 'plan', 'plans', 'days', 'within', 'window',
  'full', 'cancel', 'billing', 'email', 'switch', 'update', 'order', 'orders', 'account', 'price',
  'cost', 'costly', 'budget', 'customer', 'support', 'team', 'company', 'handbook', 'document',
  'documents', 'rule', 'rules', 'check', 'checks', 'verify', 'verified', 'status', 'ok', 'error',
  'true', 'false', 'none', 'null', 'user', 'users', 'system', 'model', 'models', 'language', 'text',
  'word', 'words', 'letter', 'letters', 'count', 'token', 'tokens', 'subword', 'number', 'numbers',
  'integer', 'code', 'data', 'json', 'python', 'function', 'input', 'output', 'context', 'prompt',
  'reply', 'response', 'query', 'search', 'result', 'results', 'value', 'values', 'list', 'dict',
  'def', 'return', 'import', 'class', 'elif', 'else', 'while', 'break', 'pass', 'try', 'except',
  'print', 'len', 'range', 'sum', 'max', 'min', 'map', 'filter', 'items', 'item', 'key', 'keys',
  'name', 'id', 'ids', 'type', 'total', 'rate', 'limit', 'page', 'pages', 'file', 'files', 'log',
  'logs', 'api', 'call', 'calls', 'request', 'requests', 'server', 'client', 'database', 'table',
  'row', 'rows', 'fast', 'slow', 'small', 'large', 'long', 'short', 'high', 'low', 'lower', 'lowest',
  'newest', 'next', 'step', 'steps', 'pair', 'pairs', 'merge', 'merged', 'byte', 'bytes',
  '0', '1', '2', '3', '4', '5', '10', '14', '20', '30', '42', '49', '60', '90', '99', '100', '256',
  '1000', '2025', '2026',
];

// Reusable English subwords & morphemes (bare only, for realistic splitting of novel words!)
const SUBWORD_MORPHEMES: readonly string[] = [
  'believ', 'berry', 'tion', 'ment', 'ness', 'able', 'ible', 'ing', 'ful', 'less', 'str', 'aw',
  'pre', 'inter', 'under', 'over', 'sub', 'com', 'con', 'pro', 'out', 'est', 'ive', 'ous', 'ent',
  'ant', 'ist', 'ize', 'ity', 'ed', 'er', 'ly', 'es', 'en', 'un', 're', 'de', 'in', 'ex', 'al', 'ic',
  'th', 'ch', 'sh', 'ph', 'qu', 'nd', 'nt', 'ng', 'ck', 'll', 'ss', 'tt', 'ee', 'oo', 'ea', 'ai',
  'ou', 'ar', 'or', 'an', 'at', 'it', 'on',
];

// Common Devanagari subword merges reflecting realistic modern multilingual tokenizers
// (Unseen Unicode symbols and emojis still fall back to authentic UTF-8 bytes 0–255!)
const DEVANAGARI_SUBWORDS: readonly string[] = [
  'नम', 'स्ते', 'धन्य', 'वाद', 'भारत', 'हिंदी', 'रिफंड', 'वापसी', 'कंपनी', 'करें', 'नहीं',
  'दिन', 'है', 'का', 'के', 'की', 'में', 'को', 'से', 'पर', 'और',
];

function buildSubwordVocab(): { set: Set<string>; maxLen: number } {
  const set = new Set<string>();
  for (const s of STRUCTURAL_VOCAB) set.add(s);
  for (const m of SUBWORD_MORPHEMES) set.add(m);
  for (const d of DEVANAGARI_SUBWORDS) {
    set.add(d);
    set.add(` ${d}`);
  }
  for (const w of BASE_WORDS) {
    set.add(w);
    set.add(` ${w}`);
    if (/^[a-z]/.test(w)) {
      const cap = w[0]!.toUpperCase() + w.slice(1);
      set.add(cap);
      set.add(` ${cap}`);
    }
  }
  let maxLen = 1;
  for (const entry of set) {
    if (entry.length > maxLen) maxLen = entry.length;
  }
  return { set, maxLen };
}

const SUBWORD_INDEX = buildSubwordVocab();
const UTF8_ENCODER = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

export interface SubwordToken {
  piece: string;
  tokenId: number;
  isUtf8Byte?: boolean;
  sourceChar?: string;
}

function encodeCharToUtf8Bytes(ch: string): number[] {
  if (UTF8_ENCODER) {
    return Array.from(UTF8_ENCODER.encode(ch));
  }
  // Pure JS UTF-8 fallback if TextEncoder unavailable
  const cp = ch.codePointAt(0) ?? 0;
  if (cp <= 0x7f) return [cp];
  if (cp <= 0x7ff) return [0xc0 | (cp >> 6), 0x80 | (cp & 0x3f)];
  if (cp <= 0xffff) {
    return [0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f)];
  }
  return [
    0xf0 | (cp >> 18),
    0x80 | ((cp >> 12) & 0x3f),
    0x80 | ((cp >> 6) & 0x3f),
    0x80 | (cp & 0x3f),
  ];
}

function tokenIdForPiece(piece: string): number {
  const pinned = PINNED_TOKEN_IDS[piece];
  if (pinned !== undefined) return pinned;
  if (piece.length === 1 && piece.charCodeAt(0) <= 255) {
    return piece.charCodeAt(0);
  }
  return 260 + (stableTextHash(piece) % 97000);
}

export function splitSubwordTokens(text: string): SubwordToken[] {
  const out: SubwordToken[] = [];
  const { set, maxLen } = SUBWORD_INDEX;
  let i = 0;

  while (i < text.length) {
    let hit: string | null = null;
    const upper = Math.min(maxLen, text.length - i);
    for (let len = upper; len >= 1; len--) {
      const sub = text.slice(i, i + len);
      if (set.has(sub)) {
        hit = sub;
        break;
      }
    }

    if (hit !== null) {
      out.push({
        piece: hit,
        tokenId: tokenIdForPiece(hit),
      });
      i += hit.length;
      continue;
    }

    const cp = text.codePointAt(i) ?? 0;
    const ch = String.fromCodePoint(cp);
    // Unseen non-ASCII Unicode characters & emojis fall back cleanly to raw UTF-8 single-byte tokens (IDs 0–255)
    if (cp > 0x7f) {
      const bytes = encodeCharToUtf8Bytes(ch);
      for (const b of bytes) {
        out.push({
          piece: `0x${b.toString(16).toUpperCase().padStart(2, '0')}`,
          tokenId: b,
          isUtf8Byte: true,
          sourceChar: ch,
        });
      }
      i += ch.length;
      continue;
    }

    out.push({
      piece: ch,
      tokenId: tokenIdForPiece(ch),
    });
    i += ch.length;
  }

  return out;
}

const BPE_PRESETS = [
  { id: 'straw', label: '“strawberry”', text: 'strawberry' },
  { id: 'eng', label: 'Plain English', text: 'The refund policy is 30 days' },
  { id: 'unb', label: '“unbelievable”', text: 'unbelievable' },
  { id: 'json', label: 'JSON Payload', text: '{"refund_days": 30, "status": "ok"}' },
  { id: 'py', label: 'Python Function', text: 'def refund(days): return days <= 30' },
  { id: 'hi', label: 'Hindi + Emoji', text: 'नमस्ते refund 🙏' },
] as const;

const MAX_DISPLAY_TOKENS = 32;
const INPUT_RATE_PER_1M = 2.5;

function BarcodeMotif({ tokenId }: { tokenId: number }) {
  // Deterministic 8-stripe opaque barcode derived purely from tokenId
  const bars = [0, 1, 2, 3, 4, 5, 6, 7].map((bit) => {
    const wide = ((tokenId >> bit) & 1) === 1;
    return { x: 2 + bit * 4.2, w: wide ? 2.6 : 1.3 };
  });
  return (
    <svg
      viewBox="0 0 36 16"
      width="36"
      height="16"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {bars.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y="1"
          width={b.w}
          height="14"
          rx="0.5"
          fill="var(--ink-heading)"
        />
      ))}
    </svg>
  );
}

export function BpeTokenizerExplorer({ title, onStateChange }: BpeTokenizerExplorerProps) {
  const [mergeStep, setMergeStep] = useState<number>(0);
  const [text, setText] = useState<string>('strawberry');
  const [visionMode, setVisionMode] = useState<'human' | 'model'>('human');

  // Precompute all 5 authentic BPE corpus snapshots (Step 0 -> Step 4) live from rules!
  const bpeSnapshots = useMemo(() => {
    const snaps: {
      step: number;
      words: string[][];
      tokenCount: number;
      pairs: { left: string; right: string; key: string; count: number }[];
      appliedRule: BpeMergeRule | null;
      nextRule: BpeMergeRule | null;
      learnedVocab: BpeMergeRule[];
    }[] = [];

    let curWords = INITIAL_BPE_WORDS.map((w) => [...w]);
    for (let s = 0; s <= BPE_MERGE_RULES.length; s++) {
      const nextRule = BPE_MERGE_RULES[s] ?? null;
      const rawPairs = countAdjacentPairsInWords(curWords);
      // Sort descending by frequency, breaking ties alphabetically
      const orderedPairs = [...rawPairs].sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        if (a.left !== b.left) return a.left < b.left ? -1 : 1;
        return a.right < b.right ? -1 : a.right > b.right ? 1 : 0;
      });
      snaps.push({
        step: s,
        words: curWords,
        tokenCount: curWords.reduce((acc, w) => acc + w.length, 0),
        pairs: orderedPairs,
        appliedRule: s > 0 ? BPE_MERGE_RULES[s - 1]! : null,
        nextRule,
        learnedVocab: BPE_MERGE_RULES.slice(0, s),
      });
      if (nextRule) {
        curWords = applyPairMergeToWords(curWords, nextRule.left, nextRule.right);
      }
    }
    return snaps;
  }, []);

  const curSnap = bpeSnapshots[mergeStep]!;
  const topPairs = curSnap.pairs.slice(0, 5);
  const maxPairCount = Math.max(3, topPairs[0]?.count ?? 1);

  const tokens = useMemo(() => splitSubwordTokens(text), [text]);
  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean).length, [text]);
  const ratioNum = words > 0 ? tokens.length / words : 0;
  const ratio = ratioNum.toFixed(2);
  const hasUtf8Bytes = useMemo(() => tokens.some((t) => t.isUtf8Byte), [tokens]);
  const isExactStrawberry = text.trim() === 'strawberry';
  const costPer100kCalls = ((tokens.length * 100_000) / 1_000_000) * INPUT_RATE_PER_1M;
  const visibleTokens = tokens.slice(0, MAX_DISPLAY_TOKENS);
  const overflowCount = Math.max(0, tokens.length - MAX_DISPLAY_TOKENS);

  useEffect(() => {
    onStateChange?.(
      `BPE Step ${mergeStep}/${BPE_MERGE_RULES.length} (${curSnap.tokenCount} tokens) · Live "${text.slice(0, 24)}" -> ${words} word(s), ${tokens.length} tokens (${ratio}x) · View=${visionMode}`
    );
  }, [mergeStep, curSnap.tokenCount, text, words, tokens.length, ratio, visionMode, onStateChange]);

  const barScaleMax = Math.max(words, tokens.length, 1);
  const wordsBarW = (words / barScaleMax) * 430;
  const tokensBarW = (tokens.length / barScaleMax) * 430;
  const tokenBarColor =
    ratioNum >= 3
      ? 'var(--semantic-warning)'
      : ratioNum > 1.6
        ? 'var(--accent-spark)'
        : 'var(--accent-primary)';

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      {/* ================= PART A: AUTHENTIC 4-STEP PAIR-ONLY BPE FUSER ================= */}
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">
            Part A · Authentic Pair-Only BPE Fuser (IDs 0–255 = raw UTF-8 single bytes)
          </div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <div className="sn-seg-row">
          <button
            type="button"
            className="sn-seg-btn"
            disabled={mergeStep === 0}
            onClick={() => setMergeStep((s) => Math.max(0, s - 1))}
          >
            ← Prev Step
          </button>
          <span className="sn-pill-accent sn-mono">
            Step {mergeStep} / {BPE_MERGE_RULES.length} · {curSnap.tokenCount} tokens
          </span>
          <button
            type="button"
            className="sn-seg-btn is-active"
            disabled={mergeStep === BPE_MERGE_RULES.length}
            onClick={() => setMergeStep((s) => Math.min(BPE_MERGE_RULES.length, s + 1))}
          >
            Next Merge →
          </button>
        </div>
      </div>

      <div className="sn-inspector-card" style={{ marginBottom: 16 }}>
        <div className="sn-inspector-top">
          <strong>
            {curSnap.appliedRule
              ? `Merge #${mergeStep}: (${curSnap.appliedRule.left} + ${curSnap.appliedRule.right}) → “${curSnap.appliedRule.merged}” (#${curSnap.appliedRule.id})`
              : 'Step 0: Start with 20 raw single-byte characters across “low · lower · lowest · newest”'}
          </strong>
          <span className="sn-mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
            Strictly 1 adjacent pair per step
          </span>
        </div>

        {/* Live Corpus Token Chips with Persistent Identity Colors (each word nowrap!) */}
        <div className="sn-token-stream" style={{ marginBottom: 12, alignItems: 'center' }}>
          {curSnap.words.map((word, wIdx) => (
            <React.Fragment key={`word-${wIdx}`}>
              {wIdx > 0 && (
                <span
                  aria-hidden="true"
                  style={{ padding: '0 6px', fontWeight: 700, color: 'var(--ink-secondary)' }}
                >
                  ·
                </span>
              )}
              <span
                style={{
                  display: 'inline-flex',
                  gap: 5,
                  alignItems: 'center',
                  flexWrap: 'nowrap',
                }}
              >
                {word.map((tok, tIdx) => {
                  const learned = LEARNED_TOKEN_STYLE[tok];
                  const isNextLeft =
                    curSnap.nextRule &&
                    tok === curSnap.nextRule.left &&
                    word[tIdx + 1] === curSnap.nextRule.right;
                  const isNextRight =
                    curSnap.nextRule &&
                    tIdx > 0 &&
                    word[tIdx - 1] === curSnap.nextRule.left &&
                    tok === curSnap.nextRule.right;
                  const isTargetPair = Boolean(isNextLeft || isNextRight);

                  return (
                    <span
                      key={`w${wIdx}-t${tIdx}-${tok}`}
                      className="sn-bpe-chip sn-mono"
                      title={
                        learned
                          ? `Learned subword token #${learned.id}`
                          : `Raw UTF-8 byte #${tok.charCodeAt(0)}`
                      }
                      style={{
                        background: learned ? learned.bg : 'var(--bg-subtle)',
                        borderColor: isTargetPair
                          ? 'var(--accent-primary)'
                          : learned
                            ? learned.border
                            : 'var(--glass-strong)',
                        borderWidth: isTargetPair ? 2 : 1,
                        color: 'var(--ink-heading)',
                      }}
                    >
                      <span className="sn-bpe-piece">{tok}</span>
                      {learned && (
                        <span
                          className="sn-bpe-id"
                          style={{ color: learned.accent, fontWeight: 700 }}
                        >
                          #{learned.id}
                        </span>
                      )}
                    </span>
                  );
                })}
              </span>
            </React.Fragment>
          ))}
        </div>

        {/* Live Adjacent-Pair Frequency SVG Bar Chart */}
        <div className="sn-svg-stage" style={{ marginBottom: 10, padding: '8px 10px' }}>
          <div className="sn-sentence-meta sn-mono" style={{ marginBottom: 4 }}>
            <span>ADJACENT-PAIR FREQUENCY TABLE (COMPUTED LIVE)</span>
            <span>
              {curSnap.nextRule
                ? `Next merge: (${curSnap.nextRule.left}, ${curSnap.nextRule.right}) → #${curSnap.nextRule.id}`
                : 'Complete · 0 pairs repeat ≥ 2×'}
            </span>
          </div>
          <svg
            viewBox="0 0 640 126"
            role="img"
            aria-label="Live adjacent-pair frequency bar chart for current BPE step"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            {topPairs.map((pair, idx) => {
              const y = 8 + idx * 23;
              const isWinner =
                curSnap.nextRule &&
                pair.left === curSnap.nextRule.left &&
                pair.right === curSnap.nextRule.right;
              const barW = (pair.count / maxPairCount) * 320;
              return (
                <g key={`pair-${pair.key}`}>
                  <text
                    x="8"
                    y={y + 13}
                    fontSize="12"
                    fontWeight={isWinner ? '700' : '600'}
                    fill={isWinner ? 'var(--accent-primary)' : 'var(--ink-heading)'}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    ({pair.left}, {pair.right})
                  </text>
                  <rect
                    x="110"
                    y={y + 2}
                    width="320"
                    height="14"
                    rx="4"
                    fill="var(--bg-subtle)"
                  />
                  <rect
                    x="110"
                    y={y + 2}
                    width={barW}
                    height="14"
                    rx="4"
                    fill={
                      isWinner
                        ? 'var(--accent-primary)'
                        : pair.count >= 2
                          ? 'var(--accent-cobalt)'
                          : 'var(--glass-strong)'
                    }
                  />
                  <text
                    x="440"
                    y={y + 13}
                    fontSize="12"
                    fontWeight="700"
                    fill={isWinner ? 'var(--accent-primary)' : 'var(--ink-primary)'}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {pair.count}×
                  </text>
                  {isWinner && curSnap.nextRule && (
                    <text
                      x="474"
                      y={y + 13}
                      fontSize="12"
                      fontWeight="700"
                      fill="var(--accent-primary)"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      NEXT → “{curSnap.nextRule.merged}” (#{curSnap.nextRule.id})
                    </text>
                  )}
                  {!curSnap.nextRule && idx === 0 && (
                    <text
                      x="474"
                      y={y + 13}
                      fontSize="12"
                      fontWeight="700"
                      fill="var(--semantic-success)"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      STOP · all pairs 1×
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Growing Vocabulary Ledger */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 6,
            alignItems: 'center',
            marginBottom: 8,
            fontSize: 12,
          }}
        >
          <span className="sn-mono" style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>
            Vocabulary:
          </span>
          <span
            className="sn-mono"
            style={{
              padding: '2px 8px',
              borderRadius: 6,
              background: 'var(--bg-subtle)',
              color: 'var(--ink-heading)',
              fontWeight: 600,
            }}
          >
            #0–255 raw UTF-8 bytes
          </span>
          {curSnap.learnedVocab.map((r) => {
            const st = LEARNED_TOKEN_STYLE[r.merged]!;
            return (
              <span
                key={`vocab-${r.id}`}
                className="sn-mono"
                style={{
                  padding: '2px 8px',
                  borderRadius: 6,
                  background: st.bg,
                  border: `1px solid ${st.border}`,
                  color: 'var(--ink-heading)',
                  fontWeight: 700,
                }}
              >
                #{r.id} “{r.merged}”
              </span>
            );
          })}
        </div>

        <p className="sn-inspector-why" style={{ margin: 0 }}>
          {curSnap.appliedRule
            ? curSnap.appliedRule.note
            : 'IDs 0–255 are reserved for raw UTF-8 single bytes so BPE can represent any character without [UNK]. Here (l, o), (o, w), and (w, e) tie at 3×; alphabetical tie-breaking selects (l, o) → #256 first.'}
        </p>
      </div>

      {/* ================= PART B: EXPANDED LIVE TOKENIZER + MODEL-VISION X-RAY ================= */}
      <div className="sn-stepper-section">
        <div className="sn-stepper-head">
          <div>
            <div className="sn-visual-kicker">
              Part B · Live Subword Tokenizer &amp; Model-Vision X-Ray
            </div>
            <strong style={{ color: 'var(--ink-heading)', fontSize: 15.5 }}>
              Type English, JSON, Python, or Non-Latin Text
            </strong>
          </div>
          <div className="sn-seg-row" role="group" aria-label="Token display mode">
            <button
              type="button"
              className={`sn-seg-btn ${visionMode === 'human' ? 'is-active' : ''}`}
              aria-pressed={visionMode === 'human'}
              onClick={() => setVisionMode('human')}
            >
              Human View
            </button>
            <button
              type="button"
              className={`sn-seg-btn ${visionMode === 'model' ? 'is-active' : ''}`}
              aria-pressed={visionMode === 'model'}
              onClick={() => setVisionMode('model')}
            >
              Model View (Integer IDs Only)
            </button>
          </div>
        </div>

        <div className="sn-seg-row" role="group" aria-label="Sample tokenizer presets">
          {BPE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`sn-seg-btn ${text === p.text ? 'is-active' : ''}`}
              aria-pressed={text === p.text}
              onClick={() => setText(p.text)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Text to tokenize"
          className="sn-text-input sn-mono"
          style={{ marginBottom: 0 }}
          placeholder="Type any sentence, JSON snippet, Python code, Hindi, or emoji…"
        />

        {/* Proportional Words vs. Tokens SVG Bar + Explicit $2.50 / 1M Cost Math */}
        <div className="sn-svg-stage" style={{ padding: '8px 10px' }}>
          <div
            className="sn-sentence-meta sn-mono"
            style={{ marginBottom: 4, flexWrap: 'wrap' }}
          >
            <span>
              WORDS VS. TOKENS ({ratio}× ratio)
            </span>
            <span style={{ color: 'var(--ink-heading)', fontWeight: 650 }}>
              100k calls = ${(costPer100kCalls).toFixed(2)} (at $2.50 / 1M input tokens)
            </span>
          </div>
          <svg
            viewBox="0 0 640 54"
            role="img"
            aria-label={`Words versus tokens bar: ${words} words compared to ${tokens.length} tokens`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            {/* Row 1: Words */}
            <text
              x="6"
              y="18"
              fontSize="12"
              fontWeight="600"
              fill="var(--ink-secondary)"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Words
            </text>
            <rect x="82" y="6" width="430" height="14" rx="4" fill="var(--bg-subtle)" />
            <rect
              x="82"
              y="6"
              width={wordsBarW}
              height="14"
              rx="4"
              fill="var(--accent-cobalt)"
            />
            <text
              x="522"
              y="18"
              fontSize="12"
              fontWeight="700"
              fill="var(--ink-heading)"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {words} word{words === 1 ? '' : 's'}
            </text>

            {/* Row 2: Tokens */}
            <text
              x="6"
              y="43"
              fontSize="12"
              fontWeight="600"
              fill="var(--ink-secondary)"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Tokens
            </text>
            <rect x="82" y="31" width="430" height="14" rx="4" fill="var(--bg-subtle)" />
            <rect
              x="82"
              y="31"
              width={tokensBarW}
              height="14"
              rx="4"
              fill={tokenBarColor}
            />
            <text
              x="522"
              y="43"
              fontSize="12"
              fontWeight="700"
              fill={tokenBarColor}
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {tokens.length} token{tokens.length === 1 ? '' : 's'}
            </text>
          </svg>
        </div>

        {/* Tiny legend + Token Stream — flips cleanly between Human View and Model-Vision X-Ray */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="sn-mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
            ␣ = leading space · Illustrative subword demo (cl100k_base-style IDs)
          </div>

          <div
            className="sn-token-stream"
            aria-label={
              visionMode === 'model'
                ? 'Model view: opaque integer token IDs only'
                : 'Human view: tokenized subword pieces and IDs'
            }
          >
            {visibleTokens.length === 0 ? (
              <span className="sn-mono" style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                Type text above to inspect its token IDs…
              </span>
            ) : (
              visibleTokens.map((t, idx) => {
                if (visionMode === 'model') {
                  return (
                    <span
                      key={`xray-${t.tokenId}-${idx}`}
                      className="sn-bpe-chip sn-mono"
                      title={`Opaque integer ID #${t.tokenId} — letters invisible to the model`}
                      style={{
                        background: 'var(--bg-subtle)',
                        borderColor: 'var(--glass-strong)',
                        color: 'var(--ink-heading)',
                        alignItems: 'center',
                        gap: 7,
                      }}
                    >
                      <BarcodeMotif tokenId={t.tokenId} />
                      <span className="sn-bpe-piece">#{t.tokenId}</span>
                    </span>
                  );
                }

                const displayPiece = t.isUtf8Byte
                  ? t.piece
                  : t.piece === ' '
                    ? '␣'
                    : t.piece.replace(/^ /, '␣');

                return (
                  <span
                    key={`tok-${t.tokenId}-${idx}`}
                    className={`sn-bpe-chip sn-mono ${t.isUtf8Byte ? '' : `is-tone-${t.tokenId % 3}`}`}
                    title={
                      t.isUtf8Byte
                        ? `Raw UTF-8 byte #${t.tokenId} (${t.piece}) from character "${t.sourceChar}"`
                        : `Subword token #${t.tokenId}`
                    }
                    style={
                      t.isUtf8Byte
                        ? {
                            background: 'var(--semantic-warning-soft)',
                            borderColor: 'var(--semantic-warning)',
                            color: 'var(--ink-heading)',
                          }
                        : undefined
                    }
                  >
                    <span className="sn-bpe-piece">{displayPiece}</span>
                    <span className="sn-bpe-id">#{t.tokenId}</span>
                  </span>
                );
              })
            )}

            {overflowCount > 0 && (
              <span
                className="sn-bpe-chip sn-mono"
                style={{
                  background: 'var(--accent-soft)',
                  borderColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary)',
                  fontWeight: 700,
                }}
              >
                +{overflowCount} more token{overflowCount === 1 ? '' : 's'}
              </span>
            )}
          </div>
        </div>

        <p className="sn-visual-takeaway" style={{ margin: 0 }}>
          {visionMode === 'model' && isExactStrawberry
            ? `Model View active: try counting the letter “r” looking only at [${tokens.map((t) => `#${t.tokenId}`).join(', ')}]! The model receives opaque integer IDs—never individual characters.`
            : visionMode === 'model'
              ? `Model View active: all ${tokens.length} pieces arrive inside the neural network purely as integer IDs (${tokens.slice(0, 6).map((t) => `#${t.tokenId}`).join(', ')}${tokens.length > 6 ? ', …' : ''}).`
              : isExactStrawberry
                ? 'Look at the 3 chips above: “strawberry” arrives as [str #496] [aw #675] [berry #15717]. Switch to Model View (Integer IDs Only) to see why counting letters is surprisingly hard.'
                : hasUtf8Bytes
                  ? `Common Devanagari subwords stay merged, while unseen Unicode characters or emojis fall back to authentic UTF-8 bytes (IDs 0–255, e.g. 0xF0) with zero broken characters or accent marks—inflating this input to ${ratio}× tokens per word.`
                  : ratioNum >= 2
                    ? `Punctuation and JSON/code syntax inflate tokens to ${ratio}× word count—so always budget using real token counts (here $${costPer100kCalls.toFixed(2)} per 100k calls at $2.50 / 1M input tokens).`
                    : 'Common English phrases tokenize close to 1 token per word, keeping sequences short and API costs predictable.'}
        </p>
      </div>
    </figure>
  );
}
