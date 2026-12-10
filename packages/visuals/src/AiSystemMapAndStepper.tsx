'use client';

import React, { useEffect, useMemo, useState } from 'react';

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
    dataIn: '“Can I get a refund on my annual plan? Bought 10 days ago.”',
    dataOut: 'Normalized text + session ID',
    why: 'Humans ask unpredictable questions in everyday phrasing—traditional if/else rules break right here.',
    moduleRef: 'Handled across all 10 modules',
  },
  {
    id: 'l2',
    num: '02',
    short: 'Context & Memory',
    role: 'Instructions + private docs',
    dataIn: 'User question + Company Policy Docs',
    dataOut: 'System rules + Top 3 matching refund clauses',
    why: 'A raw LLM has never seen your private handbook. This layer searches your docs by meaning and packs only relevant evidence into the prompt.',
    moduleRef: 'Built in Modules 02 & 03 (Context + RAG)',
  },
  {
    id: 'l3',
    num: '03',
    short: 'Foundation Model',
    role: 'Predicts one token at a time',
    dataIn: 'Prompt + Retrieved Evidence',
    dataOut: 'Streamed reply tokens or tool call',
    why: 'Reads the full context window and scores every candidate next token, picking one piece at a time based on temperature.',
    moduleRef: 'Mastered right here in Module 01',
  },
  {
    id: 'l4',
    num: '04',
    short: 'Tools & Actions',
    role: 'Checks live databases safely',
    dataIn: 'check_order(user="u_42")',
    dataOut: '{ plan: "Annual", days_ago: 10, eligible: true }',
    why: 'Models cannot query live billing state on their own. Tools and MCP servers give controlled read/write capabilities.',
    moduleRef: 'Built in Module 05 (Workflows, Tools & MCP)',
  },
  {
    id: 'l5',
    num: '05',
    short: 'Guardrails & Evals',
    role: 'Verifies truth, safety & speed',
    dataIn: 'Draft reply + policy citations',
    dataOut: 'Verified, safe reply (420ms)',
    why: 'Probabilistic outputs require error analysis, pass/fail eval gates, prompt-injection defense, and latency monitoring.',
    moduleRef: 'Built in Modules 04, 08, 09 & 10',
  },
] as const;

interface TokenCand {
  tok: string;
  logit: number;
}

const SCENARIOS: Record<string, { label: string; prefix: string; steps: TokenCand[][] }> = {
  factual: {
    label: 'Factual Prompt',
    prefix: 'The capital of France is',
    steps: [
      [
        { tok: ' Paris', logit: 6.2 },
        { tok: ' a', logit: 2.8 },
        { tok: ' Lyon', logit: 2.2 },
        { tok: ' known', logit: 1.9 },
      ],
      [
        { tok: ',', logit: 4.8 },
        { tok: '.', logit: 4.4 },
        { tok: ' —', logit: 2.1 },
        { tok: ' which', logit: 1.8 },
      ],
      [
        { tok: ' famous', logit: 4.1 },
        { tok: ' located', logit: 3.6 },
        { tok: ' home', logit: 3.1 },
        { tok: ' sunny', logit: 1.5 },
      ],
      [
        { tok: ' for', logit: 5.5 },
        { tok: ' around', logit: 2.3 },
        { tok: ' since', logit: 1.8 },
        { tok: ' under', logit: 1.2 },
      ],
    ],
  },
  creative: {
    label: 'Creative Prompt',
    prefix: 'A quiet morning café smells like',
    steps: [
      [
        { tok: ' roasted', logit: 4.1 },
        { tok: ' warm', logit: 3.8 },
        { tok: ' rain', logit: 3.0 },
        { tok: ' cardamom', logit: 2.4 },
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
        { tok: ' rain-washed', logit: 3.3 },
        { tok: ' sunlit', logit: 2.7 },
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
  const [scenarioId, setScenarioId] = useState<'factual' | 'creative'>('factual');
  const [temperature, setTemperature] = useState<number>(0.7);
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

  useEffect(() => {
    onStateChange?.(
      `Layer ${activeLayer.num} (${activeLayer.short}) · Temperature=${temperature.toFixed(1)} · Step ${generated.length}/${scenario.steps.length}`
    );
  }, [activeLayer.num, activeLayer.short, temperature, generated.length, scenario.steps.length, onStateChange]);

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
          <div className="sn-visual-kicker">Whole-System Map · Click any of the 5 layers</div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <span className="sn-pill-accent sn-mono">Layer {activeLayer.num} of 05</span>
      </div>

      <div className="sn-layer-grid" role="tablist" aria-label="Five layers of an AI application">
        {LAYERS.map((l) => {
          const selected = l.id === activeLayer.id;
          return (
            <button
              key={l.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`sn-layer-tile ${selected ? 'is-selected' : ''}`}
              onClick={() => setActiveLayerId(l.id)}
            >
              <span className="sn-mono sn-layer-num">{l.num}</span>
              <span className="sn-layer-name">{l.short}</span>
              <span className="sn-layer-role">{l.role}</span>
            </button>
          );
        })}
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
            <div className="sn-visual-kicker">Inside Layer 03 · Live Next-Token Loop</div>
            <strong style={{ color: 'var(--ink-heading)', fontSize: 15.5 }}>
              Next-Token Prediction &amp; Temperature
            </strong>
          </div>
          <div className="sn-seg-row">
            {(['factual', 'creative'] as const).map((id) => (
              <button
                key={id}
                type="button"
                className={`sn-seg-btn ${scenarioId === id ? 'is-active' : ''}`}
                onClick={() => {
                  setScenarioId(id);
                  setGenerated([]);
                }}
              >
                {SCENARIOS[id]!.label}
              </button>
            ))}
          </div>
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
              Temperature (risk vs. certainty)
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
