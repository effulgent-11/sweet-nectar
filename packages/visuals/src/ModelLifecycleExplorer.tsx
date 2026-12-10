'use client';

import React, { useEffect, useState } from 'react';

export interface ModelLifecycleExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

const STAGES = [
  {
    id: 'base',
    badge: 'Stage 1 · Pre-Training',
    name: 'Raw Base Model',
    data: 'Trillions of public internet tokens',
    reply:
      '“1. What is the refund window for annual plans? 2. What is the refund window for enterprise plans? 3. Click here for our 2024 FAQ…”',
    insight:
      'A raw base model is only an internet document completer—it mimics exam sheets or web pages instead of answering you directly.',
  },
  {
    id: 'sft',
    badge: 'Stage 2 · Post-Training (SFT)',
    name: 'Helpful Assistant',
    data: 'Curated human-assistant instruction dialogues',
    reply:
      '“Based on the attached policy, annual plans are eligible for a full refund within 30 days of purchase.”',
    insight:
      'Supervised Fine-Tuning shapes the base model to obey system instructions, cite provided context, and reply cleanly in assistant format.',
  },
  {
    id: 'rl',
    badge: 'Stage 3 · RL & Test-Time Compute',
    name: 'Reasoning Model',
    data: 'Verifiable math, code & logic reward loops',
    reply:
      '[Thinking: Purchase date = Nov 30, Today = Dec 10 -> 10 days <= 30-day rule -> Eligible] “Yes, your annual plan qualifies because 10 days is inside the 30-day window.”',
    insight:
      'Reinforcement learning teaches models to spend extra thinking tokens verifying multi-step logic before committing to a final answer.',
  },
] as const;

export function ModelLifecycleExplorer({ title, onStateChange }: ModelLifecycleExplorerProps) {
  const [stageId, setStageId] = useState<'base' | 'sft' | 'rl'>('sft');
  const [contextTokensK, setContextTokensK] = useState<number>(8);

  const stage = STAGES.find((s) => s.id === stageId) ?? STAGES[1]!;
  // Modeled middle-context recall degradation & prefill latency multiplier
  const middleRecallPct = Math.max(46, Math.round(97 - Math.log2(contextTokensK) * 7.2));
  const latencyMult = (1 + (contextTokensK / 16) * 0.85).toFixed(1);

  useEffect(() => {
    onStateChange?.(
      `Stage=${stage.name} · Context=${contextTokensK}k tokens · Middle Recall=${middleRecallPct}% · Latency=${latencyMult}x`
    );
  }, [stage.name, contextTokensK, middleRecallPct, latencyMult, onStateChange]);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">3-Stage Training Lifecycle &amp; Attention Budget</div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <span className="sn-pill-accent sn-mono">{stage.badge}</span>
      </div>

      <div className="sn-seg-row" role="tablist" aria-label="Model training stages" style={{ marginBottom: 14 }}>
        {STAGES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={stageId === s.id}
            className={`sn-seg-btn ${stageId === s.id ? 'is-active' : ''}`}
            onClick={() => setStageId(s.id)}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="sn-inspector-card" style={{ marginBottom: 16 }}>
        <div className="sn-inspector-top">
          <strong>{stage.name}</strong>
          <span className="sn-pill-amber">{stage.data}</span>
        </div>
        <div className="sn-io-box" style={{ marginBottom: 10 }}>
          <span className="sn-io-label is-ok">Same Prompt: “Can I get a refund on my annual plan?”</span>
          <span className="sn-io-val">{stage.reply}</span>
        </div>
        <p className="sn-inspector-why" style={{ margin: 0 }}>
          {stage.insight}
        </p>
      </div>

      <div className="sn-slider-panel">
        <div className="sn-slider-head">
          <label htmlFor="ctx-budget-slider" style={{ color: 'var(--ink-heading)', fontWeight: 600 }}>
            Context Window Load (distractor pages stuffed into prompt)
          </label>
          <span className="sn-mono" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
            {contextTokensK}k tokens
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
        <div className="sn-io-grid" style={{ marginTop: 10 }}>
          <div className="sn-io-box">
            <span className="sn-io-label is-ok">Attention Recall on Middle Rule</span>
            <span className="sn-io-val sn-mono" style={{ fontSize: 16, fontWeight: 700 }}>
              {middleRecallPct}%
            </span>
          </div>
          <div className="sn-io-box">
            <span className="sn-io-label is-spark">Prefill Latency &amp; Cost Multiplier</span>
            <span className="sn-io-val sn-mono" style={{ fontSize: 16, fontWeight: 700 }}>
              {latencyMult}×
            </span>
          </div>
        </div>
      </div>
    </figure>
  );
}
