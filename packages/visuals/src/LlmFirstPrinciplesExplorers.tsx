'use client';

import React, { useEffect, useState } from 'react';

interface Candidate {
  piece: string;
  pct: number;
  tone?: 'ok' | 'warn' | 'bad';
}

interface LoopStep {
  pick: string;
  candidates: Candidate[];
  takeaway: string;
}

interface LoopScenario {
  id: string;
  tab: string;
  variantA: { label: string; prefix: string; highlight: string; steps: LoopStep[] };
  variantB: { label: string; prefix: string; highlight: string; steps: LoopStep[] };
}

const LOOP_SCENARIOS: LoopScenario[] = [
  {
    id: 'shift',
    tab: '1. One word shifts everything',
    variantA: {
      label: 'Chef + soup',
      prefix: 'The chef tasted the soup and added a pinch of',
      highlight: 'chef / soup',
      steps: [
        {
          pick: ' salt',
          candidates: [
            { piece: ' salt', pct: 72, tone: 'ok' },
            { piece: ' pepper', pct: 11 },
            { piece: ' herbs', pct: 6 },
            { piece: ' nutmeg', pct: 4 },
            { piece: ' sugar', pct: 3 },
          ],
          takeaway: 'Every earlier word shapes the probability bar—"chef" and "soup" push "salt" straight to 72%.',
        },
        {
          pick: ' before',
          candidates: [
            { piece: ' before', pct: 46, tone: 'ok' },
            { piece: ' and', pct: 28 },
            { piece: ' to', pct: 14 },
            { piece: '.', pct: 8 },
            { piece: ' into', pct: 4 },
          ],
          takeaway: 'Once "salt" is glued onto the sentence, the entire updated text loops back in to score the next piece.',
        },
        {
          pick: ' serving.',
          candidates: [
            { piece: ' serving.', pct: 61, tone: 'ok' },
            { piece: ' tasting', pct: 19 },
            { piece: ' turning', pct: 9 },
            { piece: ' plating.', pct: 7 },
            { piece: ' calling', pct: 4 },
          ],
          takeaway: 'Predict one piece, attach it, repeat. No grammar rules were ever hand-coded.',
        },
      ],
    },
    variantB: {
      label: 'Baker + frosting',
      prefix: 'The baker tasted the frosting and added a pinch of',
      highlight: 'baker / frosting',
      steps: [
        {
          pick: ' vanilla',
          candidates: [
            { piece: ' vanilla', pct: 48, tone: 'ok' },
            { piece: ' sugar', pct: 24 },
            { piece: ' cinnamon', pct: 14 },
            { piece: ' cocoa', pct: 8 },
            { piece: ' salt', pct: 4 },
          ],
          takeaway: 'Change just two earlier words ("chef/soup" → "baker/frosting") and "salt" collapses from 72% to 4% while "vanilla" surges to #1.',
        },
        {
          pick: ' to',
          candidates: [
            { piece: ' to', pct: 52, tone: 'ok' },
            { piece: ' and', pct: 23 },
            { piece: ' before', pct: 14 },
            { piece: '.', pct: 7 },
            { piece: ' for', pct: 4 },
          ],
          takeaway: 'The exact same next-piece loop now follows a completely different culinary trajectory.',
        },
        {
          pick: ' balance',
          candidates: [
            { piece: ' balance', pct: 44, tone: 'ok' },
            { piece: ' brighten', pct: 26 },
            { piece: ' deepen', pct: 15 },
            { piece: ' sweeten', pct: 10 },
            { piece: ' finish', pct: 5 },
          ],
          takeaway: 'Context earlier in the prompt continuously steers every single prediction downstream.',
        },
      ],
    },
  },
  {
    id: 'steps',
    tab: '2. Why steps change intelligence',
    variantA: {
      label: 'Jump straight to answer',
      prefix: 'A bat and a ball cost $1.10. The bat costs $1.00 more than the ball. The ball costs',
      highlight: 'Direct guess',
      steps: [
        {
          pick: ' 10 cents.',
          candidates: [
            { piece: ' 10 cents.', pct: 64, tone: 'bad' },
            { piece: ' $0.10.', pct: 19, tone: 'bad' },
            { piece: ' 5 cents.', pct: 11, tone: 'ok' },
            { piece: ' $0.05.', pct: 4, tone: 'ok' },
            { piece: ' one', pct: 2 },
          ],
          takeaway: 'When forced to jump straight to an answer in one step, the model predicts the famous wrong human reflex (10 cents + $1.10 = $1.20!).',
        },
      ],
    },
    variantB: {
      label: 'Write out intermediate steps',
      prefix: 'A bat and a ball cost $1.10. The bat costs $1.00 more than the ball. Let the ball cost x, so the bat costs',
      highlight: 'Step-by-step',
      steps: [
        {
          pick: ' x + 1.',
          candidates: [
            { piece: ' x + 1.', pct: 86, tone: 'ok' },
            { piece: ' x + $1.00.', pct: 9, tone: 'ok' },
            { piece: ' 1.00.', pct: 3, tone: 'bad' },
            { piece: ' 10 cents.', pct: 1, tone: 'bad' },
            { piece: ' y.', pct: 1 },
          ],
          takeaway: 'Writing "Let the ball cost x" steers the statistical continuation onto algebra instead of the knee-jerk trap.',
        },
        {
          pick: ' Then 2x + 1 = 1.10,',
          candidates: [
            { piece: ' Then 2x + 1 = 1.10,', pct: 81, tone: 'ok' },
            { piece: ' So x + x + 1 = 1.10,', pct: 13, tone: 'ok' },
            { piece: ' Therefore', pct: 4 },
            { piece: ' Thus', pct: 2 },
          ],
          takeaway: 'Each written step becomes new input text on the very next loop pass, giving the model room to compute.',
        },
        {
          pick: ' so x = 5 cents.',
          candidates: [
            { piece: ' so x = 5 cents.', pct: 94, tone: 'ok' },
            { piece: ' giving $0.05.', pct: 4, tone: 'ok' },
            { piece: ' so x = 0.05.', pct: 2, tone: 'ok' },
          ],
          takeaway: 'Same model, same one operation—yet writing intermediate text shifted the answer from 64% wrong to 94% right.',
        },
      ],
    },
  },
  {
    id: 'illusion',
    tab: '3. Where the illusion breaks',
    variantA: {
      label: 'Private Wi-Fi password',
      prefix: "What is the Wi-Fi password for Aarav's home router?",
      highlight: 'Private fact',
      steps: [
        {
          pick: ' The password is',
          candidates: [
            { piece: ' The password is', pct: 41, tone: 'bad' },
            { piece: ' I do not have', pct: 37, tone: 'ok' },
            { piece: ' Try checking', pct: 13 },
            { piece: ' Usually it is', pct: 6, tone: 'warn' },
            { piece: ' Ask Aarav', pct: 3 },
          ],
          takeaway: 'The model cannot reach Aarav’s router. Its only move is still predicting plausible-sounding text.',
        },
        {
          pick: ' AaravHome2024.',
          candidates: [
            { piece: ' AaravHome2024.', pct: 53, tone: 'bad' },
            { piece: ' printed on the', pct: 28 },
            { piece: ' HomeWiFi123.', pct: 12, tone: 'bad' },
            { piece: ' not stored here.', pct: 7, tone: 'ok' },
          ],
          takeaway: 'Fluent, confident, and completely invented—produced by the exact same next-piece loop that nailed "salt".',
        },
      ],
    },
    variantB: {
      label: 'Private lab report',
      prefix: "Summarize the main finding in Dr. Menon's 2024 private lab report:",
      highlight: 'Unseen document',
      steps: [
        {
          pick: ' Dr. Menon’s 2024 study found',
          candidates: [
            { piece: ' Dr. Menon’s 2024 study found', pct: 58, tone: 'bad' },
            { piece: ' Please share the report', pct: 24, tone: 'ok' },
            { piece: ' The report highlights', pct: 12, tone: 'bad' },
            { piece: ' I cannot access', pct: 6, tone: 'ok' },
          ],
          takeaway: 'Because the report was never in training or in the prompt, the model defaults to academic-sounding prose.',
        },
        {
          pick: ' a 23% gain in battery cycle life.',
          candidates: [
            { piece: ' a 23% gain in battery cycle life.', pct: 49, tone: 'bad' },
            { piece: ' significant clinical improvement.', pct: 31, tone: 'bad' },
            { piece: ' lower latency across nodes.', pct: 15, tone: 'bad' },
            { piece: ' no verified source text.', pct: 5, tone: 'ok' },
          ],
          takeaway: 'There is no separate hallucination switch. Fluency and truth are two completely different things.',
        },
      ],
    },
  },
];

export function LlmPredictionLoopExplorer({
  title,
  onStateChange,
}: {
  title: string;
  onStateChange?: (summary: string) => void;
}) {
  const [scenIdx, setScenIdx] = useState(0);
  const [variant, setVariant] = useState<'A' | 'B'>('A');
  const [stepIdx, setStepIdx] = useState(0);

  const scen = LOOP_SCENARIOS[scenIdx]!;
  const active = variant === 'A' ? scen.variantA : scen.variantB;
  const maxSteps = active.steps.length;
  const clampedStep = Math.min(stepIdx, maxSteps);
  const currentStep = active.steps[Math.min(clampedStep, maxSteps - 1)]!;
  const appended = active.steps.slice(0, clampedStep).map((s) => s.pick);
  const done = clampedStep >= maxSteps;

  useEffect(() => {
    onStateChange?.(`Prediction Loop · ${scen.tab} (${active.label}, step ${clampedStep}/${maxSteps})`);
  }, [scen.tab, active.label, clampedStep, maxSteps, onStateChange]);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <span className="sn-visual-eyebrow">Interactive Loop · Watch One Prediction at a Time</span>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <div className="sn-depth-segmented" role="tablist" aria-label="Prediction loop examples">
          {LOOP_SCENARIOS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={scenIdx === i}
              className={`sn-depth-tab ${scenIdx === i ? 'is-active' : ''}`}
              onClick={() => {
                setScenIdx(i);
                setVariant('A');
                setStepIdx(0);
              }}
            >
              {s.tab}
            </button>
          ))}
        </div>
      </div>

      {/* Spatial SVG Loop Schematic */}
      <div style={{ margin: '10px 0 14px' }}>
        <svg viewBox="0 0 720 112" width="100%" style={{ display: 'block', maxHeight: 118 }} role="img" aria-label="Autoregressive next-piece prediction loop diagram">
          <defs>
            <marker id="loop-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 1 2 L 8 5 L 1 8 z" fill="var(--accent-primary)" />
            </marker>
          </defs>
          <rect x="14" y="18" width="170" height="52" rx="10" fill="var(--bg-surface)" stroke="var(--glass-strong)" strokeWidth="1.5" />
          <text x="99" y="39" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--accent-primary)">1. TEXT SO FAR</text>
          <text x="99" y="57" textAnchor="middle" fontSize="11.5" fill="var(--ink-secondary)">Prompt + {clampedStep} appended</text>

          <line x1="184" y1="44" x2="232" y2="44" stroke="var(--accent-primary)" strokeWidth="2" markerEnd="url(#loop-arrow)" />

          <rect x="236" y="18" width="194" height="52" rx="10" fill="var(--accent-soft)" stroke="var(--accent-primary)" strokeWidth="1.6" />
          <text x="333" y="39" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--accent-primary)">2. LANGUAGE MODEL</text>
          <text x="333" y="57" textAnchor="middle" fontSize="11.5" fill="var(--ink-heading)">Scores all candidate pieces</text>

          <line x1="430" y1="44" x2="478" y2="44" stroke="var(--accent-primary)" strokeWidth="2" markerEnd="url(#loop-arrow)" />

          <rect x="482" y="18" width="224" height="52" rx="10" fill="var(--bg-surface)" stroke="var(--accent-spark)" strokeWidth="1.5" />
          <text x="594" y="39" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--accent-spark)">3. PICK &amp; ATTACH</text>
          <text x="594" y="57" textAnchor="middle" fontSize="11.5" fill="var(--ink-heading)">
            {done ? 'Sequence complete' : `Top pick: "${currentStep.pick.trim()}" (${currentStep.candidates[0]?.pct}%)`}
          </text>

          <path d="M 594 70 L 594 96 L 99 96 L 99 73" fill="none" stroke="var(--accent-primary)" strokeWidth="1.8" markerEnd="url(#loop-arrow)" />
          <rect x="278" y="85" width="164" height="20" rx="6" fill="var(--bg-canvas)" />
          <text x="360" y="99" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--accent-primary)">FEED BACK &amp; REPEAT</text>
        </svg>
      </div>

      {/* Variant switcher + Step controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
        <div className="sn-depth-segmented" role="group" aria-label="Prompt variant toggle">
          <button
            type="button"
            className={`sn-depth-tab ${variant === 'A' ? 'is-active' : ''}`}
            onClick={() => {
              setVariant('A');
              setStepIdx(0);
            }}
          >
            {scen.variantA.label}
          </button>
          <button
            type="button"
            className={`sn-depth-tab ${variant === 'B' ? 'is-active' : ''}`}
            onClick={() => {
              setVariant('B');
              setStepIdx(0);
            }}
          >
            {scen.variantB.label}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="sn-btn-primary"
            disabled={done}
            onClick={() => setStepIdx((s) => Math.min(maxSteps, s + 1))}
          >
            {done ? 'Finished' : `Attach "${currentStep.pick.trim()}" & Loop →`}
          </button>
          <button type="button" className="sn-btn-secondary" onClick={() => setStepIdx(0)}>
            Reset
          </button>
        </div>
      </div>

      {/* Live sentence strip */}
      <div
        style={{
          padding: '13px 15px',
          borderRadius: 10,
          background: 'var(--bg-surface)',
          border: '1px solid var(--glass-hairline)',
          fontSize: 15.5,
          lineHeight: 1.55,
          color: 'var(--ink-heading)',
          marginBottom: 12,
        }}
      >
        <span>{active.prefix}</span>
        {appended.map((tok, i) => (
          <span
            key={i}
            style={{
              background: 'var(--accent-soft)',
              color: 'var(--accent-primary)',
              fontWeight: 650,
              padding: '1px 5px',
              borderRadius: 5,
              marginLeft: 3,
            }}
          >
            {tok}
          </span>
        ))}
        {!done && (
          <span
            style={{
              display: 'inline-block',
              marginLeft: 6,
              padding: '1px 7px',
              borderRadius: 5,
              border: '1px dashed var(--accent-spark)',
              color: 'var(--accent-spark)',
              fontSize: 13,
              fontWeight: 650,
            }}
          >
            next piece ?
          </span>
        )}
      </div>

      {/* Probability bars */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 12 }}>
        {currentStep.candidates.map((c, idx) => {
          const barColor =
            c.tone === 'bad'
              ? 'var(--semantic-error)'
              : c.tone === 'warn'
                ? 'var(--accent-spark)'
                : idx === 0
                  ? 'var(--accent-primary)'
                  : 'var(--ink-secondary)';
          return (
            <div key={c.piece} style={{ display: 'grid', gridTemplateColumns: '190px 1fr 48px', alignItems: 'center', gap: 10 }}>
              <span className="sn-mono" style={{ fontSize: 13, fontWeight: idx === 0 ? 700 : 500, color: 'var(--ink-heading)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {c.piece}
              </span>
              <div style={{ height: 12, borderRadius: 6, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                <div style={{ width: `${c.pct}%`, height: '100%', borderRadius: 6, background: barColor, transition: 'width 180ms ease' }} />
              </div>
              <span className="sn-mono" style={{ fontSize: 12.5, fontWeight: 650, color: barColor, textAlign: 'right' }}>
                {c.pct}%
              </span>
            </div>
          );
        })}
      </div>

      <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
        {currentStep.takeaway}
      </p>
    </figure>
  );
}

export function ModelBoundaryExplorer({
  title,
  onStateChange,
}: {
  title: string;
  onStateChange?: (summary: string) => void;
}) {
  const [hasRule, setHasRule] = useState(false);
  const [hasFlightTool, setHasFlightTool] = useState(false);

  useEffect(() => {
    onStateChange?.(`Model Boundary · FareRule=${hasRule ? 'ON' : 'OFF'}, LiveFlightTool=${hasFlightTool ? 'ON' : 'OFF'}`);
  }, [hasRule, hasFlightTool, onStateChange]);

  const reply =
    hasRule && hasFlightTool
      ? {
          badge: 'Verified Answer',
          tone: 'ok' as const,
          text: 'Flight 6E-204 is delayed 95 minutes today. Under your Flex fare rule (delays ≥ 60 minutes), you can rebook onto the next flight with zero change fee.',
        }
      : hasRule && !hasFlightTool
        ? {
            badge: 'Half-Grounded (Missing Live Status)',
            tone: 'warn' as const,
            text: 'Your Flex fare waives change fees on delays of 60+ minutes, but I cannot see whether Flight 6E-204 is actually delayed right now—guessing would be unreliable.',
          }
        : !hasRule && hasFlightTool
          ? {
              badge: 'Half-Grounded (Missing Fare Rule)',
              tone: 'warn' as const,
              text: 'Live board shows 6E-204 is delayed 95 minutes, but without your airline’s exact fare rule in the prompt, the model falls back to guessing generic airline policies.',
            }
          : {
              badge: 'Confident Fiction (Model Alone)',
              tone: 'bad' as const,
              text: '“Flight 6E-204 typically departs on schedule, and most domestic tickets allow a free change within 24 hours of booking.” — Smooth, plausible, and completely unverified.',
            };

  const badgeColor =
    reply.tone === 'ok'
      ? 'var(--semantic-success)'
      : reply.tone === 'warn'
        ? 'var(--accent-spark)'
        : 'var(--semantic-error)';

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <span className="sn-visual-eyebrow">Two Zones · Toggle What Enters the Prompt</span>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={hasRule ? 'sn-btn-primary' : 'sn-btn-secondary'}
            onClick={() => setHasRule((v) => !v)}
          >
            {hasRule ? '✓ Fare Rule Attached' : '+ Add Fare Rule Text'}
          </button>
          <button
            type="button"
            className={hasFlightTool ? 'sn-btn-primary' : 'sn-btn-secondary'}
            onClick={() => setHasFlightTool((v) => !v)}
          >
            {hasFlightTool ? '✓ Live Flight Board Attached' : '+ Add Live Flight Check'}
          </button>
        </div>
      </div>

      {/* Spatial Two-Zone SVG */}
      <div style={{ margin: '10px 0 14px' }}>
        <svg viewBox="0 0 720 156" width="100%" style={{ display: 'block', maxHeight: 164 }} role="img" aria-label="Inside frozen model weights versus outside documents and live tools">
          <defs>
            <marker id="bnd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 1 2 L 8 5 L 1 8 z" fill="var(--accent-primary)" />
            </marker>
          </defs>

          {/* Left Zone: Outside the Model */}
          <rect x="12" y="12" width="320" height="132" rx="12" fill="var(--bg-subtle)" stroke="var(--glass-strong)" strokeWidth="1.4" />
          <text x="26" y="32" fontSize="11" fontWeight="700" fill="var(--ink-secondary)">OUTSIDE THE MODEL · YOUR SOFTWARE</text>

          <rect x="26" y="42" width="292" height="28" rx="7" fill="var(--bg-surface)" stroke="var(--glass-hairline)" />
          <text x="36" y="60" fontSize="11.5" fill="var(--ink-heading)">Question: “Is 6E-204 delayed &amp; free to rebook?”</text>

          <rect
            x="26"
            y="76"
            width="292"
            height="28"
            rx="7"
            fill={hasRule ? 'var(--accent-soft)' : 'var(--bg-surface)'}
            stroke={hasRule ? 'var(--accent-primary)' : 'var(--glass-hairline)'}
            strokeDasharray={hasRule ? undefined : '4 3'}
          />
          <text x="36" y="94" fontSize="11.5" fontWeight={hasRule ? '650' : '400'} fill={hasRule ? 'var(--accent-primary)' : 'var(--ink-secondary)'}>
            {hasRule ? 'Doc: Flex fare — delays ≥ 60 min rebook free' : 'Document not attached (private fare rules)'}
          </text>

          <rect
            x="26"
            y="110"
            width="292"
            height="28"
            rx="7"
            fill={hasFlightTool ? 'var(--accent-soft)' : 'var(--bg-surface)'}
            stroke={hasFlightTool ? 'var(--accent-primary)' : 'var(--glass-hairline)'}
            strokeDasharray={hasFlightTool ? undefined : '4 3'}
          />
          <text x="36" y="128" fontSize="11.5" fontWeight={hasFlightTool ? '650' : '400'} fill={hasFlightTool ? 'var(--accent-primary)' : 'var(--ink-secondary)'}>
            {hasFlightTool ? 'Live API: 6E-204 Delayed 95 min (gate 14)' : 'Live flight tool not connected'}
          </text>

          {/* Prompt bridge arrow */}
          <line x1="332" y1="78" x2="386" y2="78" stroke="var(--accent-primary)" strokeWidth="2.2" markerEnd="url(#bnd-arrow)" />
          <text x="359" y="69" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent-primary)">PROMPT</text>

          {/* Right Zone: Inside the Model */}
          <rect x="392" y="12" width="316" height="132" rx="12" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeWidth="1.6" />
          <text x="408" y="32" fontSize="11" fontWeight="700" fill="var(--accent-primary)">INSIDE THE MODEL · FROZEN WEIGHTS</text>
          <text x="408" y="54" fontSize="12" fill="var(--ink-heading)">Reads only the text placed in this prompt.</text>
          <text x="408" y="74" fontSize="11.5" fill="var(--ink-secondary)">• Strong at language, structure, and logic</text>
          <text x="408" y="94" fontSize="11.5" fill="var(--ink-secondary)">• Zero access to private docs or live APIs</text>
          <rect x="408" y="108" width="284" height="26" rx="7" fill={reply.tone === 'ok' ? 'var(--accent-soft)' : 'var(--bg-subtle)'} />
          <text x="418" y="125" fontSize="11.5" fontWeight="700" fill={badgeColor}>
            Output status: {reply.badge}
          </text>
        </svg>
      </div>

      {/* Live Output Card */}
      <div
        style={{
          padding: '13px 15px',
          borderRadius: 10,
          background: 'var(--bg-surface)',
          border: `1.5px solid ${badgeColor}`,
        }}
      >
        <div style={{ fontSize: 11.5, fontWeight: 700, color: badgeColor, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>
          {reply.badge}
        </div>
        <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.55, color: 'var(--ink-heading)' }}>{reply.text}</p>
      </div>
    </figure>
  );
}
