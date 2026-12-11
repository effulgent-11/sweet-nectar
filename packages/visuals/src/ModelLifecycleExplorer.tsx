'use client';

import React, { useEffect, useState } from 'react';

export interface TrainingStagesComparatorProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

const PROMPTS = [
  {
    id: 'pwd',
    label: 'Support Question',
    prompt: '“How do I reset my account password?”',
    base: '“2. How do I delete my account? 3. How do I update billing? 4. Contact Support FAQ © 2023...”',
    sft: '“Open Settings → Security → Reset Password, then click the verification link emailed to you.”',
    rl: '[Thinking: Verify account-reset safety → avoid exposing internal admin URLs → concise steps] “Open Settings → Security → Reset Password and confirm the 15-minute link sent to your verified email.”',
  },
  {
    id: 'date',
    label: 'Multi-Step Math',
    prompt: '“Bought Nov 28, today is Dec 31. Inside our 30-day refund window?”',
    base: '“Refund Policy Template: Enter purchase date [__] and current date [__] to calculate...”',
    sft: '“Yes, November to December is roughly one month, so you should qualify!” (⚠️ Rushed—33 days > 30!)',
    rl: '[Thinking: Nov has 30 days → 30 - 28 = 2 days in Nov + 31 days in Dec = 33 days total. 33 > 30 → Ineligible] “No—33 days have elapsed since Nov 28, which is 3 days past the 30-day window.”',
  },
  {
    id: 'bug',
    label: 'Code Bug Check',
    prompt: '“Why does range(len(items)) skip the last item when popping inside the loop?”',
    base: '“In Python tutorials, Chapter 5 covers lists, tuples, dictionaries, and sets...”',
    sft: '“Mutating a list while iterating shifts indices left, causing skipped items. Iterate over a copy or build a new list.”',
    rl: '[Thinking: Trace i=0 pop shifts index 1 -> 0, loop increments i=1 skipping original index 1 → verify fix with list comprehension] “Popping shifts every later element left by 1 while i moves right by 1, skipping adjacent elements. Filter into a new list: `[x for x in items if keep(x)]`.”',
  },
] as const;

const STAGE_META = {
  base: {
    badge: 'Stage 1 · Pre-Training',
    name: 'Raw Base Model',
    data: 'Trillions of public internet tokens · Millions of GPU-hours',
    when: 'Never shipped directly to end users—it only completes documents like autocomplete on steroids.',
  },
  sft: {
    badge: 'Stage 2 · Post-Training (SFT)',
    name: 'Fast Assistant',
    data: 'Curated instruction & dialogue examples',
    when: 'Engineers pick this for fast chat, extraction, classification, and low-latency routing.',
  },
  rl: {
    badge: 'Stage 3 · RL & Thinking Tokens',
    name: 'Reasoning Model',
    data: 'Verifiable math, code & logic reward loops',
    when: 'Engineers pick this when multi-step accuracy justifies extra thinking tokens & latency.',
  },
} as const;

export function TrainingStagesComparator({
  title,
  onStateChange,
}: TrainingStagesComparatorProps) {
  const [promptId, setPromptId] = useState<'pwd' | 'date' | 'bug'>('date');
  const [stageId, setStageId] = useState<'base' | 'sft' | 'rl'>('rl');

  const p = PROMPTS.find((x) => x.id === promptId) ?? PROMPTS[1]!;
  const st = STAGE_META[stageId];

  useEffect(() => {
    onStateChange?.(`Model Birth Comparator: ${st.name} on "${p.label}"`);
  }, [st.name, p.label, onStateChange]);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">Interactive Lifecycle · Compare all 3 stages on the same prompt</div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <span className="sn-pill-accent sn-mono">{st.badge}</span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
        <div className="sn-seg-row" role="group" aria-label="Prompt selection">
          {PROMPTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sn-seg-btn ${promptId === item.id ? 'is-active' : ''}`}
              onClick={() => setPromptId(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="sn-seg-row" role="tablist" aria-label="Training stage">
          {(['base', 'sft', 'rl'] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={stageId === k}
              className={`sn-seg-btn ${stageId === k ? 'is-active' : ''}`}
              onClick={() => setStageId(k)}
            >
              {STAGE_META[k].name}
            </button>
          ))}
        </div>
      </div>

      <div className="sn-inspector-card" style={{ marginBottom: 0 }}>
        <div className="sn-inspector-top">
          <strong>{st.name}</strong>
          <span className="sn-pill-amber">{st.data}</span>
        </div>
        <div className="sn-io-box" style={{ marginBottom: 10 }}>
          <span className="sn-io-label is-spark">Prompt Sent: {p.prompt}</span>
          <span className="sn-io-val">{p[stageId]}</span>
        </div>
        <p className="sn-inspector-why" style={{ margin: 0 }}>
          <strong>Engineering take:</strong> {st.when}
        </p>
      </div>
    </figure>
  );
}

export interface ModelLifecycleExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

export function ModelLifecycleExplorer({ title, onStateChange }: ModelLifecycleExplorerProps) {
  const [contextTokensK, setContextTokensK] = useState<number>(64);
  const [needlePos, setNeedlePos] = useState<'start' | 'middle' | 'end'>('middle');

  const startRecall = Math.max(82, Math.round(99 - Math.log2(contextTokensK) * 1.9));
  const middleRecall = Math.max(44, Math.round(97 - Math.log2(contextTokensK) * 7.4));
  const endRecall = Math.max(80, Math.round(98 - Math.log2(contextTokensK) * 2.2));
  const activeRecall = needlePos === 'start' ? startRecall : needlePos === 'middle' ? middleRecall : endRecall;

  const ttftSec = (0.35 + (contextTokensK / 16) * 0.62).toFixed(2);
  const costPer1k = ((contextTokensK * 2.5) / 1000 * 1000).toFixed(2);

  // Convert recall % to SVG y-coordinates (viewBox 0..420 x 0..145, top y=24 -> 100%, bottom y=120 -> 35%)
  const toY = (pct: number) => Math.round(24 + ((100 - pct) / 65) * 94);
  const yStart = toY(startRecall);
  const yMid = toY(middleRecall);
  const yEnd = toY(endRecall);
  const needleX = needlePos === 'start' ? 56 : needlePos === 'middle' ? 210 : 364;
  const needleY = needlePos === 'start' ? yStart : needlePos === 'middle' ? yMid : yEnd;

  useEffect(() => {
    onStateChange?.(
      `Context=${contextTokensK}k tokens · Rule=${needlePos} · Recall=${activeRecall}% · TTFT=${ttftSec}s`
    );
  }, [contextTokensK, needlePos, activeRecall, ttftSec, onStateChange]);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">Interactive Attention Lab · Scrub context size &amp; rule placement</div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <span className="sn-pill-accent sn-mono">Recall: {activeRecall}% · TTFT: {ttftSec}s</span>
      </div>

      <div className="sn-slider-panel" style={{ marginBottom: 14 }}>
        <div className="sn-slider-head">
          <label htmlFor="ctx-budget-slider" style={{ color: 'var(--ink-heading)', fontWeight: 600 }}>
            Context Window Load (wiki pages stuffed into prompt)
          </label>
          <span className="sn-mono" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
            {contextTokensK}k tokens (~{Math.round(contextTokensK * 1.6)} pages)
          </span>
        </div>
        <input
          id="ctx-budget-slider"
          type="range"
          min="2"
          max="128"
          step="2"
          value={contextTokensK}
          onChange={(e) => setContextTokensK(parseInt(e.target.value, 10))}
          className="sn-range"
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 10 }}>
          <span className="sn-metric-label">Where is the crucial 30-day refund rule buried?</span>
          <div className="sn-seg-row">
            {([
              ['start', 'Start (Page 2)'],
              ['middle', 'Middle (Page 64)'],
              ['end', 'End (Page 118)'],
            ] as const).map(([pos, label]) => (
              <button
                key={pos}
                type="button"
                className={`sn-seg-btn ${needlePos === pos ? 'is-active' : ''}`}
                onClick={() => setNeedlePos(pos)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="sn-svg-stage" style={{ marginBottom: 12 }}>
        <svg viewBox="0 0 420 150" style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="U-shaped context recall curve">
          <line x1="36" y1="24" x2="392" y2="24" stroke="var(--glass-hairline)" strokeWidth="1" />
          <line x1="36" y1="71" x2="392" y2="71" stroke="var(--glass-hairline)" strokeWidth="1" />
          <line x1="36" y1="118" x2="392" y2="118" stroke="var(--glass-hairline)" strokeWidth="1" />
          <text x="6" y="28" fontSize="12" fill="var(--ink-secondary)" className="sn-mono">100%</text>
          <text x="12" y="75" fontSize="12" fill="var(--ink-secondary)" className="sn-mono">68%</text>
          <text x="12" y="122" fontSize="12" fill="var(--ink-secondary)" className="sn-mono">35%</text>

          <path
            d={`M 56 ${yStart} Q 210 ${Math.min(132, yMid + 14)} 364 ${yEnd}`}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="3"
            strokeLinecap="round"
          />

          <circle cx="56" cy={yStart} r="5" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeWidth="2.5" />
          <circle cx="210" cy={yMid} r="5" fill="var(--bg-surface)" stroke="var(--accent-spark)" strokeWidth="2.5" />
          <circle cx="364" cy={yEnd} r="5" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeWidth="2.5" />

          <circle cx={needleX} cy={needleY} r="9" fill="var(--spark-soft)" stroke="var(--accent-spark)" strokeWidth="2.5" />
          <text x={needleX} y={Math.max(16, needleY - 13)} fontSize="12" fontWeight="700" fill="var(--accent-spark)" textAnchor="middle" className="sn-mono">
            {activeRecall}% recall
          </text>

          <text x="56" y="142" fontSize="12" fill="var(--ink-secondary)" textAnchor="middle">Start</text>
          <text x="210" y="142" fontSize="12" fill="var(--ink-heading)" fontWeight="600" textAnchor="middle">Middle (Lost in Middle)</text>
          <text x="364" y="142" fontSize="12" fill="var(--ink-secondary)" textAnchor="middle">End</text>
        </svg>
      </div>

      <div className="sn-io-grid">
        <div className="sn-io-box">
          <span className="sn-io-label is-ok">Active Rule Recall ({needlePos})</span>
          <span className="sn-io-val sn-mono" style={{ fontSize: 17, fontWeight: 700 }}>
            {activeRecall}%
          </span>
        </div>
        <div className="sn-io-box">
          <span className="sn-io-label is-spark">Prefill Latency · Cost / 1k Calls</span>
          <span className="sn-io-val sn-mono" style={{ fontSize: 17, fontWeight: 700 }}>
            {ttftSec}s · ${costPer1k}
          </span>
        </div>
      </div>

      <p className="sn-visual-takeaway">
        {contextTokensK >= 32 && needlePos === 'middle'
          ? `At ${contextTokensK}k tokens, burying the refund rule in the middle drops recall to ${middleRecall}% while pushing latency to ${ttftSec}s. Shrinking context to the top 2–4k retrieved tokens fixes BOTH recall and speed.`
          : contextTokensK <= 8
            ? `Focused ${contextTokensK}k context keeps recall sharp (${activeRecall}%) and Time-to-First-Token snappy (${ttftSec}s). That is why Context Engineering (Module 02) and RAG (Module 03) win.`
            : `Even when placed near the ${needlePos}, ${contextTokensK}k tokens still burns ${ttftSec}s prefill latency and $${costPer1k} per 1,000 requests.`}
      </p>
    </figure>
  );
}
