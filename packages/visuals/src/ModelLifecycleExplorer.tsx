'use client';

import React, { useEffect, useState } from 'react';

/* ============================================================================
 * 1. TrainingStagesComparator (Lesson 1.4 — Pre-Training, SFT & RL Comparator)
 * ============================================================================ */

export interface TrainingStagesComparatorProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

type StageKey = 'base' | 'sft' | 'rl';
type PromptKey = 'pwd' | 'date' | 'bug';

interface StageOutputSpec {
  latencySec: number;
  thinkingTokens: number;
  answerTokens: number;
  statusLabel: string;
  statusTone: 'ok' | 'warn' | 'err';
  thinkingTrace?: string;
  output: string;
  footnote?: string;
}

interface TrainingPromptSpec {
  id: PromptKey;
  label: string;
  shortLabel: string;
  prompt: string;
  stages: Record<StageKey, StageOutputSpec>;
}

const TRAINING_PROMPTS: readonly TrainingPromptSpec[] = [
  {
    id: 'pwd',
    label: 'Support Question',
    shortLabel: 'Support',
    prompt: '“How do I reset my account password?”',
    stages: {
      base: {
        latencySec: 0.3,
        thinkingTokens: 0,
        answerTokens: 24,
        statusLabel: 'Continues FAQ text',
        statusTone: 'warn',
        output:
          '“2. How do I delete my account? 3. How do I update billing? 4. Contact Support FAQ © 2023...”',
        footnote: 'Predicts likely next lines of an FAQ page instead of answering.',
      },
      sft: {
        latencySec: 0.4,
        thinkingTokens: 0,
        answerTokens: 18,
        statusLabel: 'Fast · Right fit',
        statusTone: 'ok',
        output:
          '“Open Settings → Security → Reset Password, then click the verification link emailed to you.”',
        footnote: 'Direct answer in 0.4s—ideal stage for routine support.',
      },
      rl: {
        latencySec: 1.9,
        thinkingTokens: 42,
        answerTokens: 22,
        statusLabel: 'Correct · Slower',
        statusTone: 'ok',
        thinkingTrace:
          'Verify standard account-recovery steps → avoid exposing internal admin URLs → return concise instructions.',
        output:
          '“Open Settings → Security → Reset Password and confirm the 15-minute link sent to your verified email.”',
        footnote: 'Accurate, but extra thinking tokens add unnecessary latency here.',
      },
    },
  },
  {
    id: 'date',
    label: 'Multi-Step Date Math: Nov 28 → Dec 31',
    shortLabel: 'Date Math',
    prompt: '“Bought Nov 28, today is Dec 31. Inside our 30-day refund window?”',
    stages: {
      base: {
        latencySec: 0.3,
        thinkingTokens: 0,
        answerTokens: 21,
        statusLabel: 'Completes template',
        statusTone: 'warn',
        output:
          '“Refund Policy Worksheet: Enter purchase date [____] and current date [____] to check eligibility...”',
        footnote: 'Treats the question as a fill-in-the-blank document.',
      },
      sft: {
        latencySec: 0.4,
        thinkingTokens: 0,
        answerTokens: 18,
        statusLabel: 'Rushed · Wrong',
        statusTone: 'err',
        output:
          '“Yes, November to December is about one month, so your purchase qualifies for a refund.”',
        footnote: 'Skipped calendar arithmetic—33 days actually exceeds 30.',
      },
      rl: {
        latencySec: 2.6,
        thinkingTokens: 64,
        answerTokens: 24,
        statusLabel: 'Verified · Correct',
        statusTone: 'ok',
        thinkingTrace:
          'Nov has 30 days → (30 - 28) = 2 days in Nov + 31 days in Dec = 33 days total. 33 > 30 → Outside window.',
        output:
          '“No—33 days have elapsed since Nov 28, which is 3 days past the 30-day refund window.”',
        footnote: 'Extra 64 thinking tokens catch the exact calendar count.',
      },
    },
  },
  {
    id: 'bug',
    label: 'Python Loop-Pop Bug',
    shortLabel: 'Loop Bug',
    prompt: '“Why does popping inside for i in range(len(items)) skip elements?”',
    stages: {
      base: {
        latencySec: 0.3,
        thinkingTokens: 0,
        answerTokens: 20,
        statusLabel: 'Continues textbook',
        statusTone: 'warn',
        output:
          '“In Chapter 5 we introduce Python lists, tuples, dictionaries, and basic iteration patterns...”',
        footnote: 'Continues tutorial prose rather than debugging the code.',
      },
      sft: {
        latencySec: 0.5,
        thinkingTokens: 0,
        answerTokens: 22,
        statusLabel: 'Fast · High-level',
        statusTone: 'warn',
        output:
          '“Removing items while looping mutates the list length and shifts positions. Iterate over a copy instead.”',
        footnote: 'Correct direction, but skips the index-by-index trace and IndexError.',
      },
      rl: {
        latencySec: 2.5,
        thinkingTokens: 58,
        answerTokens: 28,
        statusLabel: 'Traced · Verified',
        statusTone: 'ok',
        thinkingTrace:
          'Trace items=[A,B,C]: i=0 pops A → [B,C]. Next i=1 reads C (B skipped); i=2 raises IndexError. Fix via new list.',
        output:
          '“Popping at index i shifts remaining elements left while i advances right, skipping the neighbor and raising IndexError. Build a new list: [x for x in items if keep(x)].”',
        footnote: 'Steps through indices before writing the verified fix.',
      },
    },
  },
];

const STAGE_SPECS: Record<
  StageKey,
  {
    step: string;
    stageSubtitle: string;
    shortTitle: string;
    modelName: string;
    objectiveLine: string;
    dataLine: string;
    badge: string;
    accentColor: string;
    softFill: string;
    engineeringTake: string;
  }
> = {
  base: {
    step: 'Stage 1 · Pre-Training',
    stageSubtitle: 'Pre-Training',
    shortTitle: 'PRE-TRAINING',
    modelName: 'Base Model',
    objectiveLine: 'Next-token prediction',
    dataLine: 'Trillions of public tokens',
    badge: 'Stage 1 · Pre-Training',
    accentColor: 'var(--accent-primary)',
    softFill: 'var(--accent-soft)',
    engineeringTake:
      'Pre-training adjusts billions of weights to continue text documents. Base models are never exposed directly to end users because they continue patterns instead of following instructions.',
  },
  sft: {
    step: 'Stage 2 · Fine-Tuning + Alignment (SFT + RLHF/DPO)',
    stageSubtitle: 'Fine-Tuning + Alignment (SFT + RLHF/DPO)',
    shortTitle: 'SFT + RLHF/DPO',
    modelName: 'Fast Assistant',
    objectiveLine: 'system / user / assistant',
    dataLine: 'Dialogues + alignment',
    badge: 'Stage 2 · SFT + RLHF/DPO',
    accentColor: 'var(--accent-cobalt)',
    softFill: 'var(--cobalt-soft)',
    engineeringTake:
      'Supervised Fine-Tuning trains the base weights on curated system/user/assistant dialogues, followed by RLHF or DPO preference and safety alignment. Pick this stage for extraction, classification, routing, and low-latency chat.',
  },
  rl: {
    step: 'Stage 3 · Verifiable RL (RLVR)',
    stageSubtitle: 'Verifiable RL (RLVR)',
    shortTitle: 'VERIFIABLE RL (RLVR)',
    modelName: 'Reasoning Model',
    objectiveLine: 'Checks ✓/✗ + thinking',
    dataLine: 'Verifiable math & code',
    badge: 'Stage 3 · Verifiable RL (RLVR)',
    accentColor: 'var(--accent-spark)',
    softFill: 'var(--spark-soft)',
    engineeringTake:
      'Reinforcement Learning rewards candidate outputs that pass automated math, logic, and code checks, updating weights to favor verified reasoning traces. Pick a reasoning model when multi-step accuracy justifies extra thinking tokens and wait time.',
  },
};

function toneColors(tone: 'ok' | 'warn' | 'err') {
  if (tone === 'ok') {
    return { fg: 'var(--semantic-success)', bg: 'var(--semantic-success-soft)' };
  }
  if (tone === 'err') {
    return { fg: 'var(--semantic-error)', bg: 'var(--semantic-error-soft)' };
  }
  return { fg: 'var(--semantic-warning)', bg: 'var(--semantic-warning-soft)' };
}

export function TrainingStagesComparator({
  title,
  onStateChange,
}: TrainingStagesComparatorProps) {
  const [promptId, setPromptId] = useState<PromptKey>('date');
  const [stageId, setStageId] = useState<StageKey>('base');

  const activePrompt =
    TRAINING_PROMPTS.find((item) => item.id === promptId) ?? TRAINING_PROMPTS[1]!;
  const focusedStage = STAGE_SPECS[stageId];

  useEffect(() => {
    onStateChange?.(`Stages: ${focusedStage.modelName} · ${activePrompt.shortLabel}`);
  }, [focusedStage.modelName, activePrompt.shortLabel, onStateChange]);

  const maxLatencySec = 3.0;
  const maxTokens = 96;

  // Symmetric 700px layout: 15px margin + 3×190px cards + 2×50px arrow gaps + 15px margin = 700px
  const pipelineCards: { key: StageKey; x: number }[] = [
    { key: 'base', x: 15 },
    { key: 'sft', x: 255 },
    { key: 'rl', x: 495 },
  ];

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">
            Training Pipeline &amp; Simultaneous Output Comparison
          </div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <span className="sn-pill-accent sn-mono">{focusedStage.badge}</span>
      </div>

      {/* Top SVG: 3-Stage Training Objective Funnel */}
      <div className="sn-svg-stage" style={{ marginBottom: 14 }}>
        <svg
          viewBox="0 0 700 124"
          style={{ width: '100%', height: 'auto', display: 'block' }}
          role="img"
          aria-label="Three-stage language model training pipeline from Pre-Training to Fine-Tuning and Alignment (SFT + RLHF/DPO) to Verifiable RL (RLVR)"
        >
          {/* Solid directional arrows carrying model weights across 50px gaps */}
          {[205, 445].map((gapStart) => (
            <g key={gapStart} aria-hidden="true">
              <line
                x1={gapStart + 5}
                y1={62}
                x2={gapStart + 37}
                y2={62}
                stroke="var(--ink-secondary)"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <polygon
                points={`${gapStart + 45},62 ${gapStart + 35},56 ${gapStart + 35},68`}
                fill="var(--ink-secondary)"
              />
              <text
                x={gapStart + 25}
                y={47}
                fontSize="12"
                fontWeight="600"
                fill="var(--ink-secondary)"
                textAnchor="middle"
              >
                weights
              </text>
            </g>
          ))}

          {pipelineCards.map(({ key, x }) => {
            const spec = STAGE_SPECS[key];
            const isFocused = stageId === key;
            return (
              <g
                key={key}
                role="button"
                tabIndex={0}
                aria-pressed={isFocused}
                aria-label={`Focus ${spec.step}: ${spec.modelName}`}
                style={{ cursor: 'pointer' }}
                onClick={() => setStageId(key)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setStageId(key);
                  }
                }}
              >
                <rect
                  x={x}
                  y={10}
                  width={190}
                  height={104}
                  rx={10}
                  fill={isFocused ? spec.softFill : 'var(--bg-surface)'}
                  stroke={isFocused ? spec.accentColor : 'var(--glass-strong)'}
                  strokeWidth={isFocused ? 2.4 : 1.3}
                />
                <text
                  x={x + 12}
                  y={30}
                  fontSize="12"
                  fontWeight="700"
                  fill={spec.accentColor}
                >
                  {spec.shortTitle}
                </text>
                <text
                  x={x + 12}
                  y={52}
                  fontSize="14.5"
                  fontWeight="700"
                  fill="var(--ink-heading)"
                >
                  {spec.modelName}
                </text>
                <text
                  x={x + 12}
                  y={74}
                  fontSize="12"
                  fill="var(--ink-primary)"
                >
                  {spec.dataLine}
                </text>
                <text
                  x={x + 12}
                  y={95}
                  fontSize="12"
                  fill="var(--ink-secondary)"
                >
                  {spec.objectiveLine}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Prompt selector */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 10,
        }}
      >
        <div className="sn-seg-row" role="group" aria-label="Prompt selection">
          {TRAINING_PROMPTS.map((item) => (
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
      </div>

      {/* Prompt strip */}
      <div className="sn-io-box" style={{ marginBottom: 12 }}>
        <span className="sn-io-label is-spark">Same Prompt Sent to All 3 Stages</span>
        <span className="sn-io-val" style={{ fontWeight: 600 }}>
          {activePrompt.prompt}
        </span>
      </div>

      {/* Simultaneous 3-Column Comparison */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 208px), 1fr))',
          gap: 10,
          marginBottom: 12,
        }}
      >
        {(['base', 'sft', 'rl'] as const).map((key) => {
          const spec = STAGE_SPECS[key];
          const res = activePrompt.stages[key];
          const tone = toneColors(res.statusTone);
          const isFocused = stageId === key;
          const totalTok = res.thinkingTokens + res.answerTokens;
          const latPct = Math.min(100, Math.round((res.latencySec / maxLatencySec) * 100));
          const thinkPct = Math.min(100, Math.round((res.thinkingTokens / maxTokens) * 100));
          const ansPct = Math.min(
            100 - thinkPct,
            Math.round((res.answerTokens / maxTokens) * 100)
          );

          return (
            <div
              key={key}
              role="button"
              tabIndex={0}
              aria-pressed={isFocused}
              onClick={() => setStageId(key)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setStageId(key);
                }
              }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
                padding: '13px 14px',
                borderRadius: 10,
                background: 'var(--bg-surface)',
                border: isFocused
                  ? `2px solid ${spec.accentColor}`
                  : '1px solid var(--glass-hairline)',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <div>
                    <span
                      style={{
                        display: 'block',
                        fontSize: 14,
                        fontWeight: 700,
                        color: 'var(--ink-heading)',
                        lineHeight: 1.25,
                      }}
                    >
                      {spec.modelName}
                    </span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: 12,
                        color: 'var(--ink-secondary)',
                        marginTop: 2,
                      }}
                    >
                      {spec.stageSubtitle}
                    </span>
                  </div>
                  <span
                    className="sn-mono"
                    style={{
                      fontSize: 12,
                      fontWeight: 650,
                      padding: '2px 7px',
                      borderRadius: 6,
                      background: tone.bg,
                      color: tone.fg,
                    }}
                  >
                    {res.statusLabel}
                  </span>
                </div>

                {res.thinkingTrace && (
                  <div
                    style={{
                      padding: '7px 9px',
                      borderRadius: 7,
                      background: 'var(--spark-soft)',
                      borderLeft: '2.5px solid var(--accent-spark)',
                      fontSize: 12.5,
                      lineHeight: 1.48,
                      color: 'var(--ink-primary)',
                    }}
                  >
                    <span
                      className="sn-mono"
                      style={{
                        display: 'block',
                        fontSize: 12,
                        fontWeight: 700,
                        color: 'var(--accent-spark)',
                        marginBottom: 2,
                      }}
                    >
                      Thinking ({res.thinkingTokens} tokens)
                    </span>
                    {res.thinkingTrace}
                  </div>
                )}

                <p
                  style={{
                    margin: 0,
                    fontSize: 13.5,
                    lineHeight: 1.52,
                    color: 'var(--ink-heading)',
                  }}
                >
                  {res.output}
                </p>
              </div>

              {/* Proportional Latency & Token Budget Bars */}
              <div
                style={{
                  paddingTop: 9,
                  borderTop: '1px solid var(--glass-hairline)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      color: 'var(--ink-secondary)',
                      marginBottom: 3,
                    }}
                  >
                    <span>Latency</span>
                    <span
                      className="sn-mono"
                      style={{ fontWeight: 700, color: 'var(--ink-heading)' }}
                    >
                      {res.latencySec.toFixed(1)}s
                    </span>
                  </div>
                  <div
                    style={{
                      height: 8,
                      borderRadius: 999,
                      background: 'var(--bg-subtle)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${latPct}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: spec.accentColor,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 6,
                      fontSize: 12,
                      color: 'var(--ink-secondary)',
                      marginBottom: 3,
                    }}
                  >
                    <span>Tokens</span>
                    <span
                      className="sn-mono"
                      style={{ fontWeight: 650, color: 'var(--ink-heading)', textAlign: 'right' }}
                    >
                      {res.thinkingTokens > 0
                        ? `${res.thinkingTokens} thinking + ${res.answerTokens} answer`
                        : `${totalTok} tokens`}
                    </span>
                  </div>
                  <div
                    style={{
                      height: 8,
                      borderRadius: 999,
                      background: 'var(--bg-subtle)',
                      overflow: 'hidden',
                      display: 'flex',
                    }}
                  >
                    {thinkPct > 0 && (
                      <div
                        style={{
                          width: `${thinkPct}%`,
                          height: '100%',
                          background: 'var(--accent-spark)',
                        }}
                      />
                    )}
                    <div
                      style={{
                        width: `${ansPct}%`,
                        height: '100%',
                        background:
                          key === 'sft' ? 'var(--accent-cobalt)' : 'var(--accent-primary)',
                      }}
                    />
                  </div>
                </div>

                {res.footnote && (
                  <span
                    style={{
                      fontSize: 12,
                      lineHeight: 1.4,
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    {res.footnote}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="sn-visual-takeaway" style={{ marginTop: 0 }}>
        <strong>{focusedStage.step}:</strong> {focusedStage.engineeringTake}
      </p>
    </figure>
  );
}

/* ============================================================================
 * 2. AttentionSpotlightExplorer (Lesson 1.5 — Causal Self-Attention Spotlight)
 * ============================================================================ */

export interface AttentionSpotlightExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

type AttentionSentenceId = 'winograd' | 'service_log';
type VariantKey = 'a' | 'b';

interface TokenLayout {
  id: string;
  text: string;
  x: number;
  w: number;
  role?: 'query';
}

interface AttentionArcSpec {
  targetId: string;
  weight: number;
  arcCtrlY: number;
  tier: 'primary' | 'secondary' | 'minor';
}

interface AttentionVariant {
  key: VariantKey;
  toggleLabel: string;
  resolvedTarget: string;
  queryToken: TokenLayout;
  arcs: AttentionArcSpec[];
  otherWeight: number;
  budgetSummary: string;
  explanation: string;
}

interface AttentionScenario {
  id: AttentionSentenceId;
  tabLabel: string;
  prefixTokens: TokenLayout[];
  variants: Record<VariantKey, AttentionVariant>;
}

const ATTENTION_SCENARIOS: Record<AttentionSentenceId, AttentionScenario> = {
  winograd: {
    id: 'winograd',
    tabLabel: '1. Pronoun Resolution',
    prefixTokens: [
      { id: 'the1', text: 'The', x: 12, w: 38 },
      { id: 'trophy', text: 'trophy', x: 55, w: 58 },
      { id: 'did', text: 'did', x: 118, w: 34 },
      { id: 'not', text: 'not', x: 157, w: 36 },
      { id: 'fit', text: 'fit', x: 198, w: 30 },
      { id: 'in', text: 'in', x: 233, w: 28 },
      { id: 'the2', text: 'the', x: 266, w: 36 },
      { id: 'suitcase', text: 'suitcase', x: 307, w: 68 },
      { id: 'because', text: 'because', x: 380, w: 68 },
      { id: 'it', text: 'it', x: 453, w: 34 },
      { id: 'was', text: 'was', x: 492, w: 40 },
      { id: 'too', text: 'too', x: 537, w: 38 },
    ],
    variants: {
      a: {
        key: 'a',
        toggleLabel: 'big.',
        resolvedTarget: 'trophy (78%)',
        queryToken: { id: 'query', text: 'big.', x: 580, w: 72, role: 'query' },
        arcs: [
          { targetId: 'trophy', weight: 78, arcCtrlY: -66, tier: 'primary' },
          { targetId: 'suitcase', weight: 5, arcCtrlY: -20, tier: 'minor' },
          { targetId: 'it', weight: 14, arcCtrlY: 22, tier: 'secondary' },
        ],
        otherWeight: 3,
        budgetSummary: 'trophy 78% · it 14% · suitcase 5% · other earlier words 3% · Total = 100%',
        explanation:
          'When the model reaches “big.”, causal self-attention looks strictly backward: 78% of its 100% budget concentrates on “trophy” and 14% links back through “it”, resolving what could not fit.',
      },
      b: {
        key: 'b',
        toggleLabel: 'small.',
        resolvedTarget: 'suitcase (77%)',
        queryToken: { id: 'query', text: 'small.', x: 580, w: 72, role: 'query' },
        arcs: [
          { targetId: 'trophy', weight: 5, arcCtrlY: -66, tier: 'minor' },
          { targetId: 'suitcase', weight: 77, arcCtrlY: -20, tier: 'primary' },
          { targetId: 'it', weight: 15, arcCtrlY: 22, tier: 'secondary' },
        ],
        otherWeight: 3,
        budgetSummary: 'suitcase 77% · it 15% · trophy 5% · other earlier words 3% · Total = 100%',
        explanation:
          'Flipping the final word to “small.” swings 77% of that exact backward 100% budget onto “suitcase” while keeping 15% on “it”—no earlier token ever peeks into the future.',
      },
    },
  },
  service_log: {
    id: 'service_log',
    tabLabel: '2. Engineering Error Log',
    prefixTokens: [
      { id: 'the1', text: 'The', x: 43, w: 42 },
      { id: 'server', text: 'server', x: 93, w: 62 },
      { id: 'dropped', text: 'dropped', x: 163, w: 74 },
      { id: 'the2', text: 'the', x: 245, w: 40 },
      { id: 'login', text: 'login', x: 293, w: 54 },
      { id: 'key', text: 'key', x: 355, w: 46 },
      { id: 'because', text: 'because', x: 409, w: 72 },
      { id: 'it', text: 'it', x: 489, w: 36 },
    ],
    variants: {
      a: {
        key: 'a',
        toggleLabel: 'expired.',
        resolvedTarget: 'key (79%)',
        queryToken: { id: 'query', text: 'expired.', x: 533, w: 104, role: 'query' },
        arcs: [
          { targetId: 'server', weight: 5, arcCtrlY: -66, tier: 'minor' },
          { targetId: 'key', weight: 79, arcCtrlY: -18, tier: 'primary' },
          { targetId: 'it', weight: 13, arcCtrlY: 26, tier: 'secondary' },
        ],
        otherWeight: 3,
        budgetSummary: 'key 79% · it 13% · server 5% · other earlier words 3% · Total = 100%',
        explanation:
          'At “expired.”, causal self-attention routes 79% of its backward budget onto “key” and 13% onto “it”—linking expiration to the login credential rather than the server.',
      },
      b: {
        key: 'b',
        toggleLabel: 'overloaded.',
        resolvedTarget: 'server (78%)',
        queryToken: { id: 'query', text: 'overloaded.', x: 533, w: 104, role: 'query' },
        arcs: [
          { targetId: 'server', weight: 78, arcCtrlY: -66, tier: 'primary' },
          { targetId: 'key', weight: 5, arcCtrlY: -18, tier: 'minor' },
          { targetId: 'it', weight: 14, arcCtrlY: 26, tier: 'secondary' },
        ],
        otherWeight: 3,
        budgetSummary: 'server 78% · it 14% · key 5% · other earlier words 3% · Total = 100%',
        explanation:
          'Switching the final word to “overloaded.” swings 78% of that same backward budget onto “server” and 14% onto “it”—attributing the failure strictly from earlier words.',
      },
    },
  },
};

export function AttentionSpotlightExplorer({
  title,
  onStateChange,
}: AttentionSpotlightExplorerProps) {
  const [scenarioId, setScenarioId] = useState<AttentionSentenceId>('winograd');
  const [variantKey, setVariantKey] = useState<VariantKey>('a');

  const scenario = ATTENTION_SCENARIOS[scenarioId];
  const variant = scenario.variants[variantKey];
  const queryToken = variant.queryToken;
  const allTokens = [...scenario.prefixTokens, queryToken];
  const queryCx = queryToken.x + queryToken.w / 2;

  const weightByToken = new Map<string, AttentionArcSpec>(
    variant.arcs.map((a) => [a.targetId, a])
  );

  const flipVariant = () => setVariantKey((v) => (v === 'a' ? 'b' : 'a'));

  useEffect(() => {
    onStateChange?.(`Attention: "${queryToken.text}" → ${variant.resolvedTarget}`);
  }, [queryToken.text, variant.resolvedTarget, onStateChange]);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">
            Causal Self-Attention · Strictly Backward 100% Weight Budget
          </div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <span className="sn-pill-accent sn-mono">
          “{queryToken.text}” → {variant.resolvedTarget}
        </span>
      </div>

      {/* Controls: Sentence choice + Final disambiguating token flipper */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 12,
        }}
      >
        <div className="sn-seg-row" role="group" aria-label="Example sentence">
          {(['winograd', 'service_log'] as const).map((id) => (
            <button
              key={id}
              type="button"
              className={`sn-seg-btn ${scenarioId === id ? 'is-active' : ''}`}
              onClick={() => {
                setScenarioId(id);
                setVariantKey('a');
              }}
            >
              {ATTENTION_SCENARIOS[id].tabLabel}
            </button>
          ))}
        </div>

        <div className="sn-seg-row" role="group" aria-label="Flip final disambiguating word">
          {(['a', 'b'] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={`sn-seg-btn ${variantKey === k ? 'is-active' : ''}`}
              onClick={() => setVariantKey(k)}
            >
              Final word: “{scenario.variants[k].toggleLabel}”
            </button>
          ))}
        </div>
      </div>

      {/* Interactive SVG Sentence + Strictly Backward Curved Attention Beams */}
      <div className="sn-svg-stage" style={{ marginBottom: 12 }}>
        <svg
          viewBox="0 0 680 180"
          style={{ width: '100%', height: 'auto', display: 'block' }}
          role="img"
          aria-label={`Causal self-attention beams looking strictly backward from "${queryToken.text}" to resolve ${variant.resolvedTarget}`}
        >
          {/* Curved solid attention beams looking strictly backward (drawn minor-to-primary) */}
          {[...variant.arcs]
            .sort((a, b) => a.weight - b.weight)
            .map((arc) => {
              const target = scenario.prefixTokens.find((t) => t.id === arc.targetId);
              if (!target) return null;
              const targetCx = target.x + target.w / 2;
              const midX = (queryCx + targetCx) / 2;
              const strokeW = Number((1.5 + (arc.weight / 100) * 6.7).toFixed(2));
              const color =
                arc.tier === 'primary'
                  ? 'var(--accent-primary)'
                  : arc.tier === 'secondary'
                    ? 'var(--accent-cobalt)'
                    : 'var(--ink-secondary)';

              return (
                <g key={arc.targetId}>
                  <path
                    d={`M ${queryCx} 116 Q ${midX} ${arc.arcCtrlY} ${targetCx} 82`}
                    fill="none"
                    stroke={color}
                    strokeWidth={strokeW}
                    strokeLinecap="round"
                  />
                  {/* Solid downward arrowhead onto target percentage badge */}
                  <polygon
                    points={`${targetCx},85 ${targetCx - 5},76 ${targetCx + 5},76`}
                    fill={color}
                  />
                </g>
              );
            })}

          {/* Explicit % weight badges with opaque backing so beams behind never bleed through */}
          {variant.arcs.map((arc) => {
            const target = scenario.prefixTokens.find((t) => t.id === arc.targetId);
            if (!target) return null;
            const targetCx = target.x + target.w / 2;
            const isPrimary = arc.tier === 'primary';
            const isSecondary = arc.tier === 'secondary';
            const badgeFill = isPrimary
              ? 'var(--accent-primary)'
              : isSecondary
                ? 'var(--cobalt-soft)'
                : 'var(--bg-subtle)';
            const badgeStroke = isPrimary
              ? 'var(--accent-primary)'
              : isSecondary
                ? 'var(--accent-cobalt)'
                : 'var(--glass-strong)';
            const textColor = isPrimary
              ? 'var(--accent-on-primary)'
              : isSecondary
                ? 'var(--accent-cobalt)'
                : 'var(--ink-primary)';

            return (
              <g key={`badge-${arc.targetId}`}>
                <rect
                  x={targetCx - 23}
                  y={85}
                  width={46}
                  height={22}
                  rx={11}
                  fill="var(--bg-surface)"
                />
                <rect
                  x={targetCx - 23}
                  y={85}
                  width={46}
                  height={22}
                  rx={11}
                  fill={badgeFill}
                  stroke={badgeStroke}
                  strokeWidth={1.2}
                />
                <text
                  x={targetCx}
                  y={100}
                  fontSize="12"
                  fontWeight="700"
                  fill={textColor}
                  textAnchor="middle"
                  className="sn-mono"
                >
                  {arc.weight}%
                </text>
              </g>
            );
          })}

          {/* Sentence Token Pills */}
          {allTokens.map((tok) => {
            const arc = weightByToken.get(tok.id);
            const isQuery = tok.role === 'query';
            const isPrimaryTarget = arc?.tier === 'primary';
            const isSecondaryTarget = arc?.tier === 'secondary';

            let fill = 'var(--bg-surface)';
            let stroke = 'var(--glass-hairline)';
            let strokeW = 1.2;
            let textColor = 'var(--ink-primary)';

            if (isQuery) {
              fill = 'var(--spark-soft)';
              stroke = 'var(--accent-spark)';
              strokeW = 2.2;
              textColor = 'var(--ink-heading)';
            } else if (isPrimaryTarget) {
              fill = 'var(--accent-soft)';
              stroke = 'var(--accent-primary)';
              strokeW = 2.2;
              textColor = 'var(--ink-heading)';
            } else if (isSecondaryTarget) {
              fill = 'var(--cobalt-soft)';
              stroke = 'var(--accent-cobalt)';
              strokeW = 1.6;
              textColor = 'var(--ink-heading)';
            }

            return (
              <g
                key={tok.id}
                role={isQuery ? 'button' : undefined}
                tabIndex={isQuery ? 0 : undefined}
                aria-label={isQuery ? `Focus token "${tok.text}" — click to flip` : undefined}
                style={isQuery ? { cursor: 'pointer' } : undefined}
                onClick={isQuery ? flipVariant : undefined}
                onKeyDown={
                  isQuery
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          flipVariant();
                        }
                      }
                    : undefined
                }
              >
                <rect
                  x={tok.x}
                  y={116}
                  width={tok.w}
                  height={32}
                  rx={7}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={strokeW}
                />
                <text
                  x={tok.x + tok.w / 2}
                  y={136}
                  fontSize="13"
                  fontWeight={isQuery || isPrimaryTarget || isSecondaryTarget ? '700' : '500'}
                  fill={textColor}
                  textAnchor="middle"
                >
                  {tok.text}
                </text>
              </g>
            );
          })}

          {/* Bottom directional caption & right-aligned Focus Token caption (zero clipping) */}
          <text
            x={14}
            y={168}
            fontSize="12"
            fontWeight="550"
            fill="var(--ink-secondary)"
            textAnchor="start"
          >
            ← Strictly backward (earlier tokens only)
          </text>
          <text
            x={queryToken.x + queryToken.w}
            y={168}
            fontSize="12"
            fontWeight="650"
            fill="var(--accent-spark)"
            textAnchor="end"
          >
            Focus token · click to flip
          </text>
        </svg>
      </div>

      {/* Fixed 100% Budget Bar */}
      <div
        style={{
          padding: '10px 12px',
          borderRadius: 9,
          background: 'var(--bg-surface)',
          border: '1px solid var(--glass-hairline)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 8,
            fontSize: 12,
            marginBottom: 6,
          }}
        >
          <span style={{ fontWeight: 650, color: 'var(--ink-heading)' }}>
            100% Backward Attention Weight Budget
          </span>
          <span className="sn-mono" style={{ color: 'var(--ink-secondary)' }}>
            {variant.budgetSummary}
          </span>
        </div>
        <div
          style={{
            height: 10,
            borderRadius: 999,
            overflow: 'hidden',
            display: 'flex',
            background: 'var(--bg-subtle)',
          }}
        >
          {[...variant.arcs]
            .sort((a, b) => b.weight - a.weight)
            .map((arc) => (
              <div
                key={`bar-${arc.targetId}`}
                style={{
                  width: `${arc.weight}%`,
                  height: '100%',
                  background:
                    arc.tier === 'primary'
                      ? 'var(--accent-primary)'
                      : arc.tier === 'secondary'
                        ? 'var(--accent-cobalt)'
                        : 'var(--ink-secondary)',
                }}
              />
            ))}
          <div
            style={{
              width: `${variant.otherWeight}%`,
              height: '100%',
              background: 'var(--glass-strong)',
            }}
          />
        </div>
        <div
          style={{
            marginTop: 7,
            fontSize: 12.5,
            lineHeight: 1.45,
            color: 'var(--ink-secondary)',
          }}
        >
          Causal self-attention only looks backward at earlier tokens—every token splits a fixed
          100% focus budget across what came before it.
        </div>
      </div>

      <p className="sn-visual-takeaway">{variant.explanation}</p>
    </figure>
  );
}

/* ============================================================================
 * 3. ModelLifecycleExplorer (Lesson 1.5 — Linked Context Tray + Exact U-Curve)
 * ============================================================================ */

export interface ModelLifecycleExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

export function computeContextWindowMetrics(
  contextTokensK: number,
  needlePos: 'start' | 'middle' | 'end'
) {
  const totalPages = Math.max(3, Math.round(contextTokensK * 1.6));
  const midPage = Math.max(2, Math.round(totalPages / 2));
  const endPage = totalPages <= 3 ? totalPages : totalPages - 1;
  const activePage = needlePos === 'start' ? 1 : needlePos === 'middle' ? midPage : endPage;

  const startRecall = Math.max(82, Math.round(99 - Math.log2(contextTokensK) * 1.9));
  const middleRecall = Math.max(44, Math.round(97 - Math.log2(contextTokensK) * 7.4));
  const endRecall = Math.max(80, Math.round(98 - Math.log2(contextTokensK) * 2.2));
  const activeRecall =
    needlePos === 'start' ? startRecall : needlePos === 'middle' ? middleRecall : endRecall;

  // Super-linear Time to First Token (TTFT) reflecting quadratic prefill attention scaling
  const ttftSec = (
    0.3 +
    0.018 * contextTokensK +
    0.00018 * contextTokensK * contextTokensK
  ).toFixed(2);

  // Cost per 1,000 requests at $2.50 / 1M input tokens
  const costPer1k = (contextTokensK * 2.5).toFixed(2);

  // Exact SVG U-curve coordinates (viewBox 0..420 x 0..155; top y=24 -> 100%, bottom y=116 -> 35%)
  const toY = (pct: number) => Number((24 + ((100 - pct) / 65) * 92).toFixed(2));
  const yStart = toY(startRecall);
  const yMid = toY(middleRecall);
  const yEnd = toY(endRecall);
  // Exact quadratic Bezier control point so B_y(0.5) = 0.25*yStart + 0.5*cyCtrl + 0.25*yEnd === yMid (0.0px error)
  const cyCtrl = Number((2 * yMid - 0.5 * (yStart + yEnd)).toFixed(2));

  // Beam thickness shrinks smoothly from 8.0px (tiny focused window) down to 1.8px (crowded middle)
  const loadRatio = Math.max(0, Math.min(1, (Math.log2(contextTokensK) - 1) / 6));
  const recallRatio = Math.max(0, Math.min(1, (activeRecall - 45) / (97 - 45)));
  const beamWidth = Number((1.8 + (0.65 * recallRatio + 0.35 * (1 - loadRatio)) * 6.2).toFixed(1));

  return {
    totalPages,
    midPage,
    endPage,
    activePage,
    startRecall,
    middleRecall,
    endRecall,
    activeRecall,
    ttftSec,
    costPer1k,
    yStart,
    yMid,
    yEnd,
    cyCtrl,
    beamWidth,
  };
}

export function ModelLifecycleExplorer({
  title,
  onStateChange,
}: ModelLifecycleExplorerProps) {
  const [contextTokensK, setContextTokensK] = useState<number>(64);
  const [needlePos, setNeedlePos] = useState<'start' | 'middle' | 'end'>('middle');
  const [packMode, setPackMode] = useState<'contiguous' | 'skip'>('contiguous');

  const m = computeContextWindowMetrics(contextTokensK, needlePos);

  const xStart = 68;
  const xMid = 210;
  const xEnd = 352;
  const needleX = needlePos === 'start' ? xStart : needlePos === 'middle' ? xMid : xEnd;
  const needleY = needlePos === 'start' ? m.yStart : needlePos === 'middle' ? m.yMid : m.yEnd;

  // Physical context window tray geometry (viewBox="0 0 680 112")
  const ruleW = 128;
  const ruleX = needlePos === 'start' ? 132 : needlePos === 'middle' ? 277 : 422;
  const ruleCenterX = ruleX + ruleW / 2;
  const queryCenterX = 611;
  const beamMidX = (queryCenterX + ruleCenterX) / 2;
  const recallBadgeX = Math.max(110, Math.min(542, beamMidX - 59));

  // Distractor page slices visually convey crowding as context load grows (2k -> 128k)
  const totalSlices = Math.max(2, Math.min(24, Math.round(Math.log2(contextTokensK) * 3.4)));
  const distractorRegions: { start: number; end: number }[] =
    needlePos === 'start'
      ? [{ start: 266, end: 552 }]
      : needlePos === 'middle'
        ? [
            { start: 128, end: 271 },
            { start: 411, end: 552 },
          ]
        : [{ start: 128, end: 416 }];

  const totalRegionW = distractorRegions.reduce((acc, r) => acc + (r.end - r.start), 0);
  const sliceRects: { x: number; w: number; key: string }[] = [];
  distractorRegions.forEach((reg, rIdx) => {
    const regW = reg.end - reg.start;
    const count = Math.max(1, Math.round((regW / totalRegionW) * totalSlices));
    const gap = 3;
    const sliceW = Math.max(4, (regW - gap * (count - 1)) / count);
    for (let i = 0; i < count; i += 1) {
      sliceRects.push({
        x: Number((reg.start + i * (sliceW + gap)).toFixed(1)),
        w: Number(sliceW.toFixed(1)),
        key: `r${rIdx}-s${i}`,
      });
    }
  });

  useEffect(() => {
    onStateChange?.(
      `Context ${contextTokensK}k (${needlePos}) · Recall ${m.activeRecall}% · ${packMode === 'contiguous' ? 'valid' : 'broken'}`
    );
  }, [contextTokensK, needlePos, m.activeRecall, packMode, onStateChange]);

  const recallLabelAnchor =
    needlePos === 'start' ? 'start' : needlePos === 'end' ? 'end' : 'middle';
  const recallLabelX =
    needlePos === 'start' ? xStart - 8 : needlePos === 'end' ? xEnd + 8 : xMid;

  const isContiguous = packMode === 'contiguous';
  const packTurns = [
    {
      id: 'sys',
      title: 'System',
      tokensLabel: '20 tokens',
      status: 'Pinned [0]',
      bg: 'var(--accent-soft)',
      border: 'var(--accent-primary)',
      badgeBg: 'var(--bg-surface)',
      badgeFg: 'var(--accent-primary)',
    },
    {
      id: 't1',
      title: 't1 · user',
      tokensLabel: '20 tokens',
      status: isContiguous ? 'Dropped (behind stop)' : 'Jammed in!',
      bg: isContiguous ? 'var(--bg-subtle)' : 'var(--semantic-error-soft)',
      border: isContiguous ? 'var(--glass-strong)' : 'var(--semantic-error)',
      badgeBg: 'var(--bg-surface)',
      badgeFg: isContiguous ? 'var(--ink-secondary)' : 'var(--semantic-error)',
    },
    {
      id: 't2',
      title: 't2 · user',
      tokensLabel: '60 tokens',
      status: isContiguous ? 'Overflows → STOP' : 'Skipped (hole!)',
      bg: isContiguous ? 'var(--semantic-warning-soft)' : 'var(--semantic-error-soft)',
      border: isContiguous ? 'var(--semantic-warning)' : 'var(--semantic-error)',
      badgeBg: 'var(--bg-surface)',
      badgeFg: isContiguous ? 'var(--semantic-warning)' : 'var(--semantic-error)',
    },
    {
      id: 't3',
      title: 't3 · user',
      tokensLabel: '30 tokens',
      status: 'Kept (25 left)',
      bg: 'var(--accent-soft)',
      border: 'var(--accent-primary)',
      badgeBg: 'var(--bg-surface)',
      badgeFg: 'var(--accent-primary)',
    },
  ] as const;

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">
            Interactive Context Window Lab · Scrub Load &amp; Rule Placement
          </div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <span className="sn-pill-accent sn-mono">
          Recall: {m.activeRecall}% · TTFT: {m.ttftSec}s
        </span>
      </div>

      {/* Slider & Dynamically Computed Page Position Controls */}
      <div className="sn-slider-panel" style={{ marginBottom: 14 }}>
        <div className="sn-slider-head">
          <label
            htmlFor="ctx-budget-slider"
            style={{ color: 'var(--ink-heading)', fontWeight: 600 }}
          >
            Context Window Load (handbook pages stuffed into prompt)
          </label>
          <span className="sn-mono" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
            {contextTokensK}k tokens (~{m.totalPages} pages)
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
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            marginTop: 10,
          }}
        >
          <span className="sn-metric-label">Where is §4.2 (30-Day Refund Rule) placed?</span>
          <div className="sn-seg-row" role="group" aria-label="Rule position inside context window">
            {(
              [
                ['start', 'Start (Page 1)'],
                ['middle', `Middle (Page ${m.midPage})`],
                ['end', `End (Page ${m.endPage})`],
              ] as const
            ).map(([pos, label]) => (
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

      {/* Top Stage: Physical Context Window Tray SVG + Multi-Turn Packing Preview */}
      <div className="sn-svg-stage" style={{ marginBottom: 12 }}>
        <svg
          viewBox="0 0 680 112"
          style={{ width: '100%', height: 'auto', display: 'block' }}
          role="img"
          aria-label={`Physical context window tray with ${contextTokensK}k tokens and §4.2 30-Day Rule at ${needlePos}`}
        >
          {/* Curved solid attention beam from User Query back to §4.2 Rule */}
          <path
            d={`M ${queryCenterX} 48 Q ${beamMidX} -12 ${ruleCenterX} 48`}
            fill="none"
            stroke="var(--accent-spark)"
            strokeWidth={m.beamWidth}
            strokeLinecap="round"
          />
          <polygon
            points={`${ruleCenterX},50 ${ruleCenterX - 5.5},40 ${ruleCenterX + 5.5},40`}
            fill="var(--accent-spark)"
          />

          {/* Live Beam Recall Badge */}
          <rect
            x={recallBadgeX}
            y={5}
            width={118}
            height={22}
            rx={11}
            fill="var(--bg-surface)"
            stroke="var(--accent-spark)"
            strokeWidth={1.3}
          />
          <text
            x={recallBadgeX + 59}
            y={20}
            fontSize="12"
            fontWeight="700"
            fill="var(--accent-spark)"
            textAnchor="middle"
            className="sn-mono"
          >
            Recall: {m.activeRecall}%
          </text>

          {/* Bounded Context Window Tray Outer Container */}
          <rect
            x={12}
            y={44}
            width={656}
            height={46}
            rx={10}
            fill="var(--bg-canvas)"
            stroke="var(--glass-strong)"
            strokeWidth={1.5}
          />

          {/* Slot 0: Pinned System Rules */}
          <rect
            x={18}
            y={50}
            width={104}
            height={34}
            rx={7}
            fill="var(--accent-soft)"
            stroke="var(--accent-primary)"
            strokeWidth={1.5}
          />
          <text
            x={70}
            y={71}
            fontSize="12"
            fontWeight="700"
            fill="var(--ink-heading)"
            textAnchor="middle"
          >
            System Rules
          </text>

          {/* Distractor Handbook Page Slices */}
          {sliceRects.map((s) => (
            <rect
              key={s.key}
              x={s.x}
              y={53}
              width={s.w}
              height={28}
              rx={3}
              fill="var(--bg-subtle)"
              stroke="var(--glass-hairline)"
              strokeWidth={1}
            />
          ))}

          {/* Highlighted Amber §4.2: 30-Day Rule Block */}
          <rect
            x={ruleX}
            y={49}
            width={ruleW}
            height={36}
            rx={7}
            fill="var(--semantic-warning-soft)"
            stroke="var(--accent-spark)"
            strokeWidth={2.2}
          />
          <text
            x={ruleCenterX}
            y={71}
            fontSize="12"
            fontWeight="700"
            fill="var(--ink-heading)"
            textAnchor="middle"
          >
            §4.2: 30-Day Rule
          </text>

          {/* Right Edge: User Query */}
          <rect
            x={560}
            y={50}
            width={102}
            height={34}
            rx={7}
            fill="var(--cobalt-soft)"
            stroke="var(--accent-cobalt)"
            strokeWidth={1.5}
          />
          <text
            x={queryCenterX}
            y={71}
            fontSize="12"
            fontWeight="700"
            fill="var(--ink-heading)"
            textAnchor="middle"
          >
            User Query
          </text>

          {/* Tray Footer Labels */}
          <text x={18} y={106} fontSize="12" fill="var(--ink-secondary)">
            Slot 0 · Pinned
          </text>
          <text
            x={340}
            y={106}
            fontSize="12"
            fill="var(--ink-secondary)"
            textAnchor="middle"
            className="sn-mono"
          >
            Handbook Pages (~{m.totalPages} pages · Page {m.activePage} highlighted)
          </text>
          <text x={662} y={106} fontSize="12" fill="var(--ink-secondary)" textAnchor="end">
            Right Edge
          </text>
        </svg>

        {/* Compact Multi-Turn Packing Preview bridging directly to Lab 1.5 pack_context */}
        <div
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: '1px solid var(--glass-hairline)',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              marginBottom: 9,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-heading)' }}>
                Multi-Turn Packing Preview
              </span>
              <span className="sn-mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                budget = 75 tokens
              </span>
            </div>
            <div className="sn-seg-row" role="group" aria-label="Multi-turn packing strategy">
              <button
                type="button"
                className={`sn-seg-btn ${isContiguous ? 'is-active' : ''}`}
                onClick={() => setPackMode('contiguous')}
              >
                Contiguous Pack (Valid)
              </button>
              <button
                type="button"
                className={`sn-seg-btn ${!isContiguous ? 'is-active' : ''}`}
                onClick={() => setPackMode('skip')}
              >
                Skip Middle Turn (Broken)
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(136px, 1fr))',
              gap: 8,
              marginBottom: 9,
            }}
          >
            {packTurns.map((turn) => (
              <div
                key={turn.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: turn.bg,
                  border: `1.5px solid ${turn.border}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-heading)' }}>
                    {turn.title}
                  </span>
                  <span className="sn-mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                    {turn.tokensLabel}
                  </span>
                </div>
                <span
                  className="sn-mono"
                  style={{
                    alignSelf: 'flex-start',
                    fontSize: 12,
                    fontWeight: 650,
                    padding: '1px 6px',
                    borderRadius: 5,
                    background: turn.badgeBg,
                    color: turn.badgeFg,
                  }}
                >
                  {turn.status}
                </span>
              </div>
            ))}
          </div>

          <div
            style={{
              padding: '8px 11px',
              borderRadius: 8,
              background: isContiguous
                ? 'var(--semantic-success-soft)'
                : 'var(--semantic-error-soft)',
              borderLeft: `3px solid ${
                isContiguous ? 'var(--semantic-success)' : 'var(--semantic-error)'
              }`,
              fontSize: 12.5,
              lineHeight: 1.48,
              color: 'var(--ink-heading)',
            }}
          >
            {isContiguous ? (
              <>
                <strong className="sn-mono">Kept: [System, t3] (50 / 75 tokens)</strong> — Walk
                backward from newest: <span className="sn-mono">t3</span> (30) fits with 25
                remaining, <span className="sn-mono">t2</span> (60) overflows →{' '}
                <strong>STOP immediately</strong>, keeping a strictly contiguous history starting on{' '}
                <span className="sn-mono">user</span>.
              </>
            ) : (
              <>
                <strong className="sn-mono">Kept: [System, t1, t3] (70 / 75 tokens · Broken)</strong>{' '}
                — Skipping <span className="sn-mono">t2</span> jams{' '}
                <span className="sn-mono">t1</span> next to <span className="sn-mono">t3</span>,
                leaving a <strong>silent conversational hole</strong> (and if{' '}
                <span className="sn-mono">t2</span> were an{' '}
                <span className="sn-mono">assistant</span> reply left without its{' '}
                <span className="sn-mono">user</span> prompt, APIs reject it with HTTP 400).
              </>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Stage: Mathematically Exact SVG U-Curve */}
      <div className="sn-svg-stage" style={{ marginBottom: 12 }}>
        <svg
          viewBox="0 0 420 155"
          style={{ width: '100%', height: 'auto', display: 'block' }}
          role="img"
          aria-label="U-shaped recall accuracy curve across start, middle, and end positions of the context window"
        >
          {/* Horizontal Reference Gridlines */}
          <line x1="42" y1="24" x2="394" y2="24" stroke="var(--glass-hairline)" strokeWidth="1" />
          <line x1="42" y1="70" x2="394" y2="70" stroke="var(--glass-hairline)" strokeWidth="1" />
          <line x1="42" y1="116" x2="394" y2="116" stroke="var(--glass-hairline)" strokeWidth="1" />
          <text
            x="36"
            y="28"
            fontSize="12"
            fill="var(--ink-secondary)"
            textAnchor="end"
            className="sn-mono"
          >
            100%
          </text>
          <text
            x="36"
            y="74"
            fontSize="12"
            fill="var(--ink-secondary)"
            textAnchor="end"
            className="sn-mono"
          >
            68%
          </text>
          <text
            x="36"
            y="120"
            fontSize="12"
            fill="var(--ink-secondary)"
            textAnchor="end"
            className="sn-mono"
          >
            35%
          </text>

          {/* Exact Quadratic Bezier U-Curve passing dead-through (210, yMid) at t = 0.5 */}
          <path
            d={`M ${xStart} ${m.yStart} Q ${xMid} ${m.cyCtrl} ${xEnd} ${m.yEnd}`}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Interactive Position Nodes */}
          {(
            [
              { pos: 'start', cx: xStart, cy: m.yStart, stroke: 'var(--accent-primary)' },
              { pos: 'middle', cx: xMid, cy: m.yMid, stroke: 'var(--accent-spark)' },
              { pos: 'end', cx: xEnd, cy: m.yEnd, stroke: 'var(--accent-primary)' },
            ] as const
          ).map((pt) => (
            <circle
              key={pt.pos}
              cx={pt.cx}
              cy={pt.cy}
              r="5.5"
              fill="var(--bg-surface)"
              stroke={pt.stroke}
              strokeWidth="2.5"
              style={{ cursor: 'pointer' }}
              onClick={() => setNeedlePos(pt.pos)}
            />
          ))}

          {/* Active Highlight Ring */}
          <circle
            cx={needleX}
            cy={needleY}
            r="9.5"
            fill="var(--spark-soft)"
            stroke="var(--accent-spark)"
            strokeWidth="2.5"
          />
          <text
            x={recallLabelX}
            y={Math.max(15, needleY - 14)}
            fontSize="12"
            fontWeight="700"
            fill="var(--accent-spark)"
            textAnchor={recallLabelAnchor}
            className="sn-mono"
          >
            {m.activeRecall}% recall
          </text>

          {/* X-Axis Position Labels */}
          <text x={xStart} y="144" fontSize="12" fill="var(--ink-secondary)" textAnchor="middle">
            Start (p.1)
          </text>
          <text
            x={xMid}
            y="144"
            fontSize="12"
            fill="var(--ink-heading)"
            fontWeight="650"
            textAnchor="middle"
          >
            Middle (Lost · p.{m.midPage})
          </text>
          <text x={xEnd} y="144" fontSize="12" fill="var(--ink-secondary)" textAnchor="middle">
            End (p.{m.endPage})
          </text>
        </svg>
      </div>

      {/* Live Metrics Readout */}
      <div className="sn-io-grid">
        <div className="sn-io-box">
          <span className="sn-io-label is-ok">
            Active Rule Recall ({needlePos} · Page {m.activePage} of {m.totalPages})
          </span>
          <span className="sn-io-val sn-mono" style={{ fontSize: 17, fontWeight: 700 }}>
            {m.activeRecall}%
          </span>
        </div>
        <div className="sn-io-box">
          <span className="sn-io-label is-spark">Wait Time (TTFT) · Cost / 1k Calls</span>
          <span className="sn-io-val sn-mono" style={{ fontSize: 17, fontWeight: 700 }}>
            {m.ttftSec}s · ${m.costPer1k}
          </span>
          <span style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
            illustrative · $2.50 / 1M uncached input tokens
          </span>
        </div>
      </div>

      <p className="sn-visual-takeaway">
        {contextTokensK >= 32 && needlePos === 'middle'
          ? `At ${contextTokensK}k tokens (~${m.totalPages} pages), context rot—semantic distractors and conflicting clauses competing for focus—buries §4.2 in the middle and dilutes recall to ${m.middleRecall}%, while reading all those extra input tokens pushes Time to First Token (wait time) to ${m.ttftSec}s ($${m.costPer1k} per 1,000 calls; illustrative model at $2.50 / 1M uncached input tokens). Sending only the 2–4k retrieved tokens fixes recall, speed, and cost together.`
          : contextTokensK <= 8
            ? `A tight ${contextTokensK}k context (~${m.totalPages} pages) avoids context rot so focus stays sharp (${m.activeRecall}% recall), Time to First Token stays snappy (${m.ttftSec}s), and spend stays low ($${m.costPer1k} per 1,000 calls; illustrative model at $2.50 / 1M uncached input tokens). That is why Retrieval-Augmented Generation (RAG) beats stuffing whole handbooks.`
            : `Even when §4.2 sits near the ${needlePos} (Page ${m.activePage}), ${contextTokensK}k tokens still introduces context rot across unrelated pages while reading all those extra input tokens pushes Time to First Token (wait time) to ${m.ttftSec}s ($${m.costPer1k} per 1,000 calls; illustrative model at $2.50 / 1M uncached input tokens).`}
      </p>
    </figure>
  );
}
