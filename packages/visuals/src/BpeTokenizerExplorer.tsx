'use client';

import React, { useEffect, useMemo, useState } from 'react';

export interface EncodingGoldilocksExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

const GOLDILOCKS_MODES = {
  char: {
    label: '1. Single Characters',
    vocabSize: '~256 entries',
    seqLen: '37 tokens (4.1× longer)',
    unknownRisk: 'Zero [UNK] crashes',
    attentionCost: '16.8× compute blow-up!',
    pieces: ['R','e','f','u','n','d','␣','p','o','l','i','c','y',':','␣','$','4','9','.','9','9','␣','(','3','0','d',')'],
    verdict: 'Tiny dictionary, brutal sequence length: spelling out every character explodes Transformer attention compute and memory.',
  },
  word: {
    label: '2. Whole Words',
    vocabSize: '2,000,000+ entries!',
    seqLen: '7 tokens (short)',
    unknownRisk: 'Crashes on typos, IDs & code ([UNK])',
    attentionCost: 'Giant embedding table',
    pieces: ['Refund', 'policy:', '[UNK: $49.99]', 'within', '30', '[UNK: days!]'],
    verdict: 'Short sequences, impossible dictionary: any new product code, typo, or punctuation combination collapses into [UNK].',
  },
  subword: {
    label: '3. Subwords (BPE · Used Today)',
    vocabSize: '~100k sweet spot',
    seqLen: '9 tokens (compact)',
    unknownRisk: 'Zero [UNK] crashes',
    attentionCost: '1.0× balanced baseline',
    pieces: ['Refund', ' policy', ':', ' $', '49', '.', '99', ' within', ' 30', ' days', '!'],
    verdict: 'The Goldilocks winner: common words stay whole while rare words, prices, and code break cleanly into reusable Lego bricks.',
  },
} as const;

export function EncodingGoldilocksExplorer({
  title,
  onStateChange,
}: EncodingGoldilocksExplorerProps) {
  const [mode, setMode] = useState<'char' | 'word' | 'subword'>('subword');
  const m = GOLDILOCKS_MODES[mode]!;

  useEffect(() => {
    onStateChange?.(`Encoding Goldilocks: ${m.label} -> ${m.seqLen}`);
  }, [m.label, m.seqLen, onStateChange]);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">Interactive Trade-Off · Same sentence, 3 encoding strategies</div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <div className="sn-seg-row">
          {(['char', 'word', 'subword'] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={`sn-seg-btn ${mode === k ? 'is-active' : ''}`}
              onClick={() => setMode(k)}
            >
              {GOLDILOCKS_MODES[k]!.label}
            </button>
          ))}
        </div>
      </div>

      <div className="sn-io-grid" style={{ marginBottom: 12 }}>
        <div className="sn-io-box">
          <span className="sn-io-label is-ok">Dictionary Size / Unknowns</span>
          <span className="sn-io-val sn-mono">
            {m.vocabSize} · {m.unknownRisk}
          </span>
        </div>
        <div className="sn-io-box">
          <span className="sn-io-label is-spark">Sequence Length / Attention Impact</span>
          <span className="sn-io-val sn-mono">
            {m.seqLen} · {m.attentionCost}
          </span>
        </div>
      </div>

      <div className="sn-token-stream">
        {m.pieces.map((p, idx) => (
          <span key={`${p}-${idx}`} className={`sn-bpe-chip is-tone-${idx % 3}`}>
            <span className="sn-bpe-piece">{p}</span>
          </span>
        ))}
      </div>

      <p className="sn-visual-takeaway">{m.verdict}</p>
    </figure>
  );
}

export interface BpeTokenizerExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

const BPE_MERGE_STEPS = [
  {
    step: 0,
    rule: 'Start with raw individual characters on tiny corpus: “low”, “lower”, “lowest”, “newest”',
    tokens: ['l','o','w', '·', 'l','o','w','e','r', '·', 'l','o','w','e','s','t', '·', 'n','e','w','e','s','t'],
    note: 'Count every adjacent pair: (e, s) appears 2×, (s, t) appears 2×, (l, o) appears 3×!',
  },
  {
    step: 1,
    rule: 'Merge #1: Most frequent pair (l + o = 3×) fuses into new token “lo” (#257)',
    tokens: ['lo','w', '·', 'lo','w','e','r', '·', 'lo','w','e','s','t', '·', 'n','e','w','e','s','t'],
    note: 'Next most frequent pair is (lo + w = 3×)!',
  },
  {
    step: 2,
    rule: 'Merge #2: (lo + w = 3×) fuses into whole root token “low” (#258)',
    tokens: ['low', '·', 'low','e','r', '·', 'low','e','s','t', '·', 'n','e','w','e','s','t'],
    note: 'Now “low” is one single brick, while “e+s” and “s+t” repeat across both “lowest” and “newest”!',
  },
  {
    step: 3,
    rule: 'Merge #3: (e + s + t = 2×) fuses into reusable suffix “est” (#259)',
    tokens: ['low', '·', 'low','er', '·', 'low','est', '·', 'new','est'],
    note: 'Repeat 100,000 times on internet text and BPE naturally discovers English roots, prefixes, and chunks like [str | aw | berry]!',
  },
] as const;

const DEMO_VOCAB = [
  'refund',
  'annual',
  'policy',
  'status',
  'return',
  'days',
  'berry',
  'believ',
  'able',
  'str',
  'aw',
  'un',
  'def',
  '30',
  '2026',
  'ok',
  '": ',
  '{"',
  '"}',
  '", "',
  '<=',
  '(',
  ')',
  ': ',
  ' ',
];

const BPE_PRESETS = [
  { id: 'straw', label: '“strawberry”', text: 'strawberry' },
  { id: 'unb', label: '“unbelievable”', text: 'unbelievable' },
  { id: 'json', label: 'JSON Payload', text: '{"refund_days": 30, "status": "ok"}' },
  { id: 'py', label: 'Python Function', text: 'def refund(days): return days <= 30' },
  { id: 'hi', label: 'Non-Latin (Hindi)', text: 'नमस्ते refund' },
] as const;

export function splitSubwordTokens(text: string): { piece: string; tokenId: number }[] {
  const vocab = DEMO_VOCAB;
  const maxLen = Math.max(...vocab.map((v) => v.length));
  const out: { piece: string; tokenId: number }[] = [];
  let i = 0;
  while (i < text.length) {
    let hit: string | null = null;
    for (let len = Math.min(maxLen, text.length - i); len >= 1; len--) {
      const sub = text.slice(i, i + len);
      if (vocab.includes(sub)) {
        hit = sub;
        break;
      }
    }
    const piece = hit ?? text[i]!;
    let hash = 1024;
    for (let k = 0; k < piece.length; k++) {
      hash = (hash * 33 + piece.charCodeAt(k)) % 98000;
    }
    out.push({ piece, tokenId: 1000 + hash });
    i += piece.length;
  }
  return out;
}

export function BpeTokenizerExplorer({ title, onStateChange }: BpeTokenizerExplorerProps) {
  const [mergeStep, setMergeStep] = useState<number>(0);
  const [text, setText] = useState<string>('strawberry');

  const tokens = useMemo(() => splitSubwordTokens(text), [text]);
  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean).length, [text]);
  const ratio = words > 0 ? (tokens.length / words).toFixed(2) : '0.00';
  const estCostPer1M = ((tokens.length * 2.5) / 10).toFixed(2);
  const curMerge = BPE_MERGE_STEPS[mergeStep]!;

  useEffect(() => {
    onStateChange?.(
      `BPE Step ${mergeStep}/3 · Input "${text.slice(0, 24)}" -> ${words} word(s), ${tokens.length} tokens (${ratio}x)`
    );
  }, [mergeStep, text, words, tokens.length, ratio, onStateChange]);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">Part A · Watch BPE Invent Subwords Step-by-Step</div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <div className="sn-seg-row">
          <button
            type="button"
            className="sn-seg-btn"
            disabled={mergeStep === 0}
            onClick={() => setMergeStep((s) => Math.max(0, s - 1))}
          >
            ← Prev Merge
          </button>
          <span className="sn-pill-accent sn-mono">Merge {mergeStep} / 3</span>
          <button
            type="button"
            className="sn-seg-btn is-active"
            disabled={mergeStep === 3}
            onClick={() => setMergeStep((s) => Math.min(3, s + 1))}
          >
            Next Merge →
          </button>
        </div>
      </div>

      <div className="sn-inspector-card" style={{ marginBottom: 16 }}>
        <div className="sn-inspector-top">
          <strong>{curMerge.rule}</strong>
        </div>
        <div className="sn-token-stream" style={{ marginBottom: 10 }}>
          {curMerge.tokens.map((tok, idx) =>
            tok === '·' ? (
              <span key={idx} style={{ padding: '4px 6px', color: 'var(--ink-secondary)' }}>
                ·
              </span>
            ) : (
              <span key={`${tok}-${idx}`} className={`sn-bpe-chip is-tone-${idx % 3}`}>
                <span className="sn-bpe-piece">{tok}</span>
              </span>
            )
          )}
        </div>
        <p className="sn-inspector-why" style={{ margin: 0 }}>
          {curMerge.note}
        </p>
      </div>

      <div className="sn-stepper-section">
        <div className="sn-stepper-head">
          <div>
            <div className="sn-visual-kicker">Part B · Live Subword Tokenizer &amp; Cost Meter</div>
            <strong style={{ color: 'var(--ink-heading)', fontSize: 15.5 }}>
              Type Anything or Test Real Payloads
            </strong>
          </div>
          <span className="sn-pill-accent sn-mono">
            {words} word{words === 1 ? '' : 's'} → {tokens.length} tokens ({ratio}×) · ~${estCostPer1M}/100k calls
          </span>
        </div>

        <div className="sn-seg-row">
          {BPE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`sn-seg-btn ${text === p.text ? 'is-active' : ''}`}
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
          placeholder="Type any word, JSON snippet, or code…"
        />

        <div className="sn-token-stream" aria-label="Tokenized subword pieces">
          {tokens.slice(0, 28).map((t, idx) => (
            <span key={`${t.piece}-${idx}`} className={`sn-bpe-chip is-tone-${idx % 3}`}>
              <span className="sn-bpe-piece">{t.piece === ' ' ? '␣' : t.piece}</span>
              <span className="sn-bpe-id sn-mono">#{t.tokenId}</span>
            </span>
          ))}
        </div>

        <p className="sn-visual-takeaway" style={{ margin: 0 }}>
          {text.toLowerCase().includes('strawberry')
            ? 'Look at the 3 chips above: “strawberry” arrives as [str | aw | berry]—three integer IDs. The model never directly sees ten separate letter tokens.'
            : Number(ratio) >= 2
              ? `Punctuation, symbols, or non-Latin characters inflate tokens ${ratio}× above word count—which is why naive word counts break API budgets.`
              : 'Common English roots stay whole as single tokens while rare pieces split cleanly into reusable subwords.'}
        </p>
      </div>
    </figure>
  );
}
