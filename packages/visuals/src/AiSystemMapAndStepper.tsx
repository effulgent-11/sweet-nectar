'use client';

import React, { useEffect, useMemo, useState } from 'react';

export interface TraditionalVsAiRulesExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

const CUSTOMER_CASES = [
  {
    id: 'c1',
    label: 'Simple phrasing',
    msg: '“I want a refund please.”',
    ruleHit: true,
    ruleResult: 'MATCH -> keyword "refund" found -> Route to Billing',
    aiResult: 'Intent: REFUND_REQUEST (99%) -> Extract policy & account context',
    note: 'Exact keyword rules look fine on textbook phrasing—lulling teams into thinking if/else is enough.',
  },
  {
    id: 'c2',
    label: 'Natural phrasing',
    msg: '“Bought annual 10 days ago, picked the wrong tier—can you reverse the charge?”',
    ruleHit: false,
    ruleResult: 'FAIL -> word "refund" never appears -> Dumped into General Queue!',
    aiResult: 'Intent: REFUND_REQUEST (97%) · Plan: Annual · Age: 10 days',
    note: 'Humans rarely use the exact keyword you hardcoded. Traditional rules silently misroute real customers.',
  },
  {
    id: 'c3',
    label: 'Negation trap',
    msg: '“I do NOT want a refund, just switch my billing email.”',
    ruleHit: false,
    ruleResult: 'FAIL -> sees "refund" -> Auto-triggers cancellation workflow!!',
    aiResult: 'Intent: UPDATE_BILLING_EMAIL (98%) · Negation respected',
    note: 'Keyword matching gets fooled by negation—turning a harmless email edit into an accidental cancellation.',
  },
  {
    id: 'c4',
    label: 'Private fact gap',
    msg: '“Does my Pro plan qualify for a refund after 10 days?”',
    ruleHit: false,
    ruleResult: 'FAIL -> cannot combine language understanding + policy check',
    aiResult: '⚠️ Needs Layer 2 (Your Policy) + Layer 4 (Order DB)—a raw LLM alone will guess!',
    note: 'AI unlocks natural phrasing, but introduces a brand-new failure mode: without grounded context, it invents confident answers.',
  },
] as const;

export function TraditionalVsAiRulesExplorer({
  title,
  onStateChange,
}: TraditionalVsAiRulesExplorerProps) {
  const [idx, setIdx] = useState(1);
  const c = CUSTOMER_CASES[idx]!;

  useEffect(() => {
    onStateChange?.(`Two Worlds Comparator: testing "${c.label}" (Rules=${c.ruleHit ? 'PASS' : 'FAIL'})`);
  }, [c.label, c.ruleHit, onStateChange]);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">Interactive Contrast · Click 4 real customer messages</div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <span className="sn-pill-accent sn-mono">Case {idx + 1} of 4</span>
      </div>

      <div className="sn-seg-row" style={{ marginBottom: 12 }}>
        {CUSTOMER_CASES.map((item, i) => (
          <button
            key={item.id}
            type="button"
            className={`sn-seg-btn ${i === idx ? 'is-active' : ''}`}
            onClick={() => setIdx(i)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="sn-sentence-stage" style={{ marginBottom: 12 }}>
        <div className="sn-sentence-meta sn-mono">
          <span>Incoming Customer Message</span>
          <span>Live comparison</span>
        </div>
        <div className="sn-sentence-text">{c.msg}</div>
      </div>

      <div className="sn-io-grid">
        <div className="sn-io-box">
          <span className={`sn-io-label ${c.ruleHit ? 'is-ok' : 'is-spark'}`}>
            Traditional Code · if &quot;refund&quot; in msg
          </span>
          <span className="sn-io-val">{c.ruleResult}</span>
        </div>
        <div className="sn-io-box">
          <span className="sn-io-label is-ok">AI Language System</span>
          <span className="sn-io-val">{c.aiResult}</span>
        </div>
      </div>

      <p className="sn-visual-takeaway">{c.note}</p>
    </figure>
  );
}

export interface AiSystemMapAndStepperProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

const LAYERS = [
  {
    id: 'l1',
    num: '01',
    short: 'User Input',
    role: 'Messy human intent',
    dataIn: '“Bought annual 10 days ago—can I get a refund?”',
    dataOut: 'Normalized text + authenticated user_id="u_42"',
    why: 'Captures unpredictable human phrasing and attaches session identity before touching any model.',
    moduleRef: 'Handled across all 10 modules',
  },
  {
    id: 'l2',
    num: '02',
    short: 'Context & Memory',
    role: 'Instructions + private docs',
    dataIn: 'User question + Private Company Handbook',
    dataOut: 'System rules + Top 3 clauses: “Annual refund window = 30 days”',
    why: 'A raw LLM has never seen your private handbook. This layer searches your docs by meaning and packs verified policy clauses straight into the prompt.',
    moduleRef: 'Built in Modules 02 & 03 (Context + RAG)',
  },
  {
    id: 'l3',
    num: '03',
    short: 'Foundation Model',
    role: 'Predicts 1 token at a time',
    dataIn: 'System Rules + Retrieved Policy + User Question',
    dataOut: 'Next-token stream or structured tool request',
    why: 'Reads everything in its context window and scores every candidate next token, sampling one piece at a time shaped by temperature.',
    moduleRef: 'Mastered right here in Module 01',
  },
  {
    id: 'l4',
    num: '04',
    short: 'Tools & Actions',
    role: 'Checks live databases safely',
    dataIn: 'check_order(user_id="u_42")',
    dataOut: '{ plan: "Annual", purchased_days_ago: 10, eligible: true }',
    why: 'Policy documents alone cannot tell when a specific customer paid. Tools and MCP servers give controlled read/write access to live business state.',
    moduleRef: 'Built in Modules 05 & 06 (Tools, MCP & Agents)',
  },
  {
    id: 'l5',
    num: '05',
    short: 'Guardrails & Evals',
    role: 'Verifies truth, safety & speed',
    dataIn: 'Draft reply + policy citation + latency trace',
    dataOut: 'Verified safe answer delivered in 420ms',
    why: 'Because models are probabilistic, engineering requires eval suites, citation checks, prompt-injection defense, and live latency telemetry.',
    moduleRef: 'Built in Modules 04, 08, 09 & 10',
  },
] as const;

interface TokenCand {
  tok: string;
  logit: number;
}

const SCENARIOS: Record<
  'ungrounded' | 'grounded' | 'creative',
  { label: string; contextBanner: string; prefix: string; steps: TokenCand[][] }
> = {
  ungrounded: {
    label: 'Refund (No Policy in Layer 2)',
    contextBanner: '⚠️ Layer 2 OFF: Model has ZERO company handbook—guessing purely from public internet averages.',
    prefix: 'Annual plans qualify for a',
    steps: [
      [
        { tok: ' 90', logit: 5.6 },
        { tok: ' 14', logit: 4.9 },
        { tok: ' 30', logit: 4.5 },
        { tok: ' full', logit: 3.9 },
      ],
      [
        { tok: '-day', logit: 6.4 },
        { tok: ' day', logit: 4.1 },
        { tok: ' calendar', logit: 2.2 },
        { tok: ' business', logit: 1.8 },
      ],
      [
        { tok: ' refund', logit: 6.1 },
        { tok: ' money-back', logit: 3.9 },
        { tok: ' guarantee', logit: 3.1 },
        { tok: ' window', logit: 2.8 },
      ],
      [
        { tok: '.', logit: 5.8 },
        { tok: ' policy.', logit: 3.2 },
        { tok: ' period.', logit: 2.6 },
        { tok: '!', logit: 1.4 },
      ],
    ],
  },
  grounded: {
    label: 'Refund (Layer 2 Policy Attached!)',
    contextBanner: '✓ Layer 2 ON: Context contains [Policy §4.2: Annual plans receive a full refund within 30 days].',
    prefix: 'Annual plans qualify for a',
    steps: [
      [
        { tok: ' 30', logit: 7.4 },
        { tok: ' full', logit: 3.9 },
        { tok: ' 90', logit: 0.4 },
        { tok: ' 14', logit: 0.3 },
      ],
      [
        { tok: '-day', logit: 6.5 },
        { tok: ' day', logit: 4.0 },
        { tok: ' calendar', logit: 2.1 },
        { tok: ' business', logit: 1.6 },
      ],
      [
        { tok: ' full', logit: 5.2 },
        { tok: ' refund', logit: 4.9 },
        { tok: ' money-back', logit: 2.4 },
        { tok: ' credit', logit: 1.8 },
      ],
      [
        { tok: ' refund.', logit: 6.6 },
        { tok: ' return.', logit: 2.5 },
        { tok: ' credit.', logit: 2.0 },
        { tok: ' window.', logit: 1.5 },
      ],
    ],
  },
  creative: {
    label: 'Creative Drafting',
    contextBanner: 'Open drafting: higher temperature lets vivid secondary words compete with predictable clichés.',
    prefix: 'A quiet morning café smells like',
    steps: [
      [
        { tok: ' roasted', logit: 4.1 },
        { tok: ' warm', logit: 3.8 },
        { tok: ' rain', logit: 3.0 },
        { tok: ' cardamom', logit: 2.6 },
      ],
      [
        { tok: ' espresso', logit: 4.2 },
        { tok: ' cinnamon', logit: 3.6 },
        { tok: ' croissants', logit: 3.4 },
        { tok: ' cedarwood', logit: 2.6 },
      ],
      [
        { tok: ' and', logit: 5.0 },
        { tok: ',', logit: 3.5 },
        { tok: ' drifting', logit: 2.8 },
        { tok: ' over', logit: 2.1 },
      ],
      [
        { tok: ' fresh', logit: 4.1 },
        { tok: ' toasted', logit: 3.7 },
        { tok: ' sunlit', logit: 3.3 },
        { tok: ' rain-washed', logit: 2.9 },
      ],
    ],
  },
};

export function computeSoftmaxProbs(logits: number[], temperature: number): number[] {
  if (logits.length === 0) return [];
  if (temperature <= 0.01) {
    const best = Math.max(...logits);
    return logits.map((x) => (x === best ? 1 : 0));
  }
  const scaled = logits.map((x) => x / temperature);
  const top = Math.max(...scaled);
  const exps = scaled.map((x) => Math.exp(x - top));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

export function AiSystemMapAndStepper({ title, onStateChange }: AiSystemMapAndStepperProps) {
  const [activeLayerId, setActiveLayerId] = useState<string>('l3');
  const [layer2On, setLayer2On] = useState<boolean>(true);
  const [layer4On, setLayer4On] = useState<boolean>(true);
  const [scenarioId, setScenarioId] = useState<'ungrounded' | 'grounded' | 'creative'>('ungrounded');
  const [temperature, setTemperature] = useState<number>(0.0);
  const [generated, setGenerated] = useState<{ tok: string; prob: number }[]>([]);

  const activeLayer = LAYERS.find((l) => l.id === activeLayerId) ?? LAYERS[2]!;
  const scenario = SCENARIOS[scenarioId]!;
  const stepIdx = generated.length;
  const done = stepIdx >= scenario.steps.length;
  const currentCands = scenario.steps[Math.min(stepIdx, scenario.steps.length - 1)]!;

  const scoredCands = useMemo(() => {
    const probs = computeSoftmaxProbs(
      currentCands.map((c) => c.logit),
      temperature
    );
    return currentCands.map((c, i) => ({ ...c, prob: probs[i] ?? 0 }));
  }, [currentCands, temperature]);

  const systemOutcome = !layer2On
    ? {
        ok: false,
        badge: 'HALLUCINATION · Layer 2 Missing',
        reply: '“Annual plans qualify for a 90-day refund!” (Invented—your real handbook was never placed in context.)',
      }
    : !layer4On
      ? {
          ok: false,
          badge: 'BLIND TO LIVE DATA · Layer 4 Missing',
          reply: '“Our policy allows 30-day refunds, but I cannot check when you actually bought your plan.”',
        }
      : {
          ok: true,
          badge: 'VERIFIED END-TO-END · All 5 Layers Active',
          reply: '“Your Annual plan was purchased 10 days ago, which qualifies under our 30-day refund policy (§4.2). Ready to process?”',
        };

  useEffect(() => {
    onStateChange?.(
      `Layer ${activeLayer.num} (${activeLayer.short}) · L2=${layer2On ? 'ON' : 'OFF'} L4=${layer4On ? 'ON' : 'OFF'} · T=${temperature.toFixed(1)}`
    );
  }, [activeLayer.num, activeLayer.short, layer2On, layer4On, temperature, onStateChange]);

  const handlePredictNext = () => {
    if (done) return;
    let picked = scoredCands[0]!;
    if (temperature > 0.05) {
      const r = Math.random();
      let acc = 0;
      for (const c of scoredCands) {
        acc += c.prob;
        if (r <= acc) {
          picked = c;
          break;
        }
      }
    }
    setGenerated((prev) => [...prev, { tok: picked.tok, prob: picked.prob }]);
  };

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">Whole-System Map · Inspect all 5 layers &amp; toggle faults live</div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <div className="sn-seg-row">
          <button
            type="button"
            className={`sn-seg-btn ${layer2On ? 'is-active' : ''}`}
            onClick={() => setLayer2On((v) => !v)}
          >
            Layer 02 Policy: {layer2On ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`sn-seg-btn ${layer4On ? 'is-active' : ''}`}
            onClick={() => setLayer4On((v) => !v)}
          >
            Layer 04 Live DB: {layer4On ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      <div className="sn-layer-grid" role="tablist" aria-label="Five layers of an AI application">
        {LAYERS.map((l) => {
          const selected = l.id === activeLayer.id;
          const disabled = (l.id === 'l2' && !layer2On) || (l.id === 'l4' && !layer4On);
          return (
            <button
              key={l.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`sn-layer-tile ${selected ? 'is-selected' : ''}`}
              style={disabled ? { opacity: 0.45, borderStyle: 'dashed' } : undefined}
              onClick={() => setActiveLayerId(l.id)}
            >
              <span className="sn-mono sn-layer-num">{l.num}</span>
              <span className="sn-layer-name">{l.short}</span>
              <span className="sn-layer-role">{disabled ? 'TURNED OFF' : l.role}</span>
            </button>
          );
        })}
      </div>

      <div
        className={`sn-feedback-box ${systemOutcome.ok ? 'is-correct' : 'is-wrong'}`}
        style={{ marginTop: 0, marginBottom: 14 }}
      >
        <div className="sn-mono" style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
          {systemOutcome.badge}
        </div>
        <div>{systemOutcome.reply}</div>
      </div>

      <div className="sn-inspector-card">
        <div className="sn-inspector-top">
          <strong>
            Layer {activeLayer.num} · {activeLayer.short}
          </strong>
          <span className="sn-pill-amber">{activeLayer.moduleRef}</span>
        </div>
        <p className="sn-inspector-why">{activeLayer.why}</p>
        <div className="sn-io-grid">
          <div className="sn-io-box">
            <span className="sn-io-label is-spark">Enters Layer {activeLayer.num}</span>
            <span className="sn-io-val">{activeLayer.dataIn}</span>
          </div>
          <div className="sn-io-box">
            <span className="sn-io-label is-ok">Leaves Layer {activeLayer.num}</span>
            <span className="sn-io-val">{activeLayer.dataOut}</span>
          </div>
        </div>
      </div>

      <div className="sn-stepper-section">
        <div className="sn-stepper-head">
          <div>
            <div className="sn-visual-kicker">Inside Layer 03 · Prove Why Grounding Beats Temperature</div>
            <strong style={{ color: 'var(--ink-heading)', fontSize: 15.5 }}>
              Next-Token Prediction &amp; Temperature Explorer
            </strong>
          </div>
          <div className="sn-seg-row">
            {(['ungrounded', 'grounded', 'creative'] as const).map((id) => (
              <button
                key={id}
                type="button"
                className={`sn-seg-btn ${scenarioId === id ? 'is-active' : ''}`}
                onClick={() => {
                  setScenarioId(id);
                  setGenerated([]);
                  if (id === 'creative' && temperature === 0) setTemperature(0.8);
                }}
              >
                {SCENARIOS[id]!.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sn-visual-takeaway" style={{ margin: 0 }}>
          {scenario.contextBanner}
        </div>

        <div className="sn-sentence-stage">
          <div className="sn-sentence-meta sn-mono">
            <span>Generated one token at a time</span>
            <span>
              Step {Math.min(stepIdx + 1, scenario.steps.length)} / {scenario.steps.length}
            </span>
          </div>
          <div className="sn-sentence-text">
            <span>{scenario.prefix}</span>
            {generated.map((g, i) => (
              <span
                key={`${g.tok}-${i}`}
                className="sn-token-chip"
                title={`Predicted at ${Math.round(g.prob * 100)}% probability`}
              >
                {g.tok}
              </span>
            ))}
            {!done && <span className="sn-cursor-bar" aria-hidden="true" />}
          </div>
        </div>

        <div className="sn-slider-panel">
          <div className="sn-slider-head">
            <label htmlFor="ai-temp-slider" style={{ color: 'var(--accent-spark)', fontWeight: 600 }}>
              Temperature T (sharpness vs. randomness)
            </label>
            <span className="sn-mono" style={{ fontWeight: 700, color: 'var(--ink-heading)' }}>
              {temperature.toFixed(1)}
            </span>
          </div>
          <input
            id="ai-temp-slider"
            type="range"
            min="0"
            max="1.4"
            step="0.1"
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="sn-range"
          />
          <div className="sn-slider-ticks">
            <span>0.0 · Greedy (always #1)</span>
            <span>0.7 · Balanced</span>
            <span>1.4 · Creative / Risky</span>
          </div>
        </div>

        <div className="sn-prob-list">
          {scoredCands.map((c, idx) => {
            const pct = Math.round(c.prob * 100);
            return (
              <div key={c.tok} className="sn-prob-row">
                <span className="sn-mono sn-prob-tok">“{c.tok}”</span>
                <div className="sn-prob-track">
                  <div
                    className={`sn-prob-fill ${idx === 0 ? 'is-top' : ''}`}
                    style={{ width: `${Math.max(pct, 2)}%` }}
                  />
                </div>
                <span className="sn-mono sn-prob-pct">{pct}%</span>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            id="predict-next-token-btn"
            className="sn-btn-primary"
            disabled={done}
            onClick={handlePredictNext}
          >
            {done ? 'Sequence Complete (4 tokens)' : 'Predict & Append Next Token'}
          </button>
          <button type="button" className="sn-btn-secondary" onClick={() => setGenerated([])}>
            Reset
          </button>
        </div>
      </div>
    </figure>
  );
}
