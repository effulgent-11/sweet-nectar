'use client';

import React, { useEffect, useMemo, useState } from 'react';

export interface BpeTokenizerExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

const DEMO_VOCAB = [
  'strawberry',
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
] as const;

/** Educational greedy BPE-style subword splitter (keeps 'strawberry' visibly split into str|aw|berry) */
export function splitSubwordTokens(text: string): { piece: string; tokenId: number }[] {
  const vocab = DEMO_VOCAB.filter((v) => v !== 'strawberry');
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
  const [text, setText] = useState<string>('strawberry');

  const tokens = useMemo(() => splitSubwordTokens(text), [text]);
  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean).length, [text]);
  const ratio = words > 0 ? (tokens.length / words).toFixed(2) : '0.00';

  useEffect(() => {
    onStateChange?.(
      `BPE Tokenizer: "${text.slice(0, 28)}" -> ${words} word(s), ${tokens.length} tokens (${ratio}x)`
    );
  }, [text, words, tokens.length, ratio, onStateChange]);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">Interactive Subword Tokenizer · Type or click a sample</div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <span className="sn-pill-accent sn-mono">
          {words} word{words === 1 ? '' : 's'} → {tokens.length} tokens ({ratio}×)
        </span>
      </div>

      <div className="sn-seg-row" style={{ marginBottom: 12 }}>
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
        placeholder="Type any word, JSON snippet, or code…"
      />

      <div className="sn-token-stream" aria-label="Tokenized subword pieces">
        {tokens.slice(0, 24).map((t, idx) => (
          <span key={`${t.piece}-${idx}`} className={`sn-bpe-chip is-tone-${idx % 3}`}>
            <span className="sn-bpe-piece">{t.piece === ' ' ? '␣' : t.piece}</span>
            <span className="sn-bpe-id sn-mono">#{t.tokenId}</span>
          </span>
        ))}
      </div>

      <p className="sn-visual-takeaway">
        {text.toLowerCase().includes('strawberry')
          ? 'Look at the 3 chunks above: “strawberry” arrives as [str | aw | berry]—three integer IDs. The model never directly sees ten individual letters.'
          : Number(ratio) >= 2
            ? `Punctuation, keys, and symbols split aggressively (${ratio}× more tokens than words)—which is why JSON and code cost far more than naive word counts predict.`
            : 'Common English roots stay intact as single tokens while rare pieces split into smaller subwords.'}
      </p>
    </figure>
  );
}
