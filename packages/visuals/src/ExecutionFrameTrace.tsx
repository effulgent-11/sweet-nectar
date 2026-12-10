'use client';

import React, { useEffect, useState } from 'react';

export type TraceMode = 'eval_trace' | 'python_defaults';

interface TraceStep {
  stepTitle: string;
  activeLine: number;
  summary: string;
  stackFrames: { frame: string; bindings: { name: string; target: string; alert?: boolean }[] }[];
  heapNodes: { id: string; label: string; value: string; highlight?: 'accent' | 'error' | 'success' }[];
}

const PYTHON_CODE = [
  "def append_event(event, bucket=[]):",
  "    bucket.append(event)",
  "    return bucket",
  "",
  "a = append_event('login')     # User A",
  "b = append_event('checkout')  # User B",
];

const PYTHON_STEPS: TraceStep[] = [
  {
    stepTitle: 'Step 1 · def Executes Once',
    activeLine: 1,
    summary: 'Python runs def as an executable statement, allocating ONE list@0x7f1a on the heap and storing it inside append_event.__defaults__.',
    stackFrames: [
      { frame: 'module frame', bindings: [{ name: 'append_event', target: 'func@0x4a02' }] },
    ],
    heapNodes: [
      { id: 'fn', label: 'func@0x4a02', value: '__defaults__ = (list@0x7f1a,)', highlight: 'accent' },
      { id: 'list', label: 'list@0x7f1a', value: '[]', highlight: 'accent' },
    ],
  },
  {
    stepTitle: "Step 2 · Call 1: append_event('login')",
    activeLine: 5,
    summary: "No second argument is passed, so bucket binds directly to list@0x7f1a and mutates it in place to ['login'].",
    stackFrames: [
      { frame: 'module frame', bindings: [{ name: 'a', target: 'list@0x7f1a' }] },
      { frame: 'call #1 (User A)', bindings: [{ name: 'event', target: "'login'" }, { name: 'bucket', target: 'list@0x7f1a' }] },
    ],
    heapNodes: [
      { id: 'fn', label: 'func@0x4a02', value: '__defaults__ = (list@0x7f1a,)' },
      { id: 'list', label: 'list@0x7f1a', value: "['login']", highlight: 'accent' },
    ],
  },
  {
    stepTitle: "Step 3 · Call 2: append_event('checkout')",
    activeLine: 6,
    summary: "User B omits bucket—Python reuses the SAME list@0x7f1a from __defaults__. User B now sees User A's 'login' event!",
    stackFrames: [
      { frame: 'module frame', bindings: [{ name: 'a, b', target: 'BOTH -> list@0x7f1a', alert: true }] },
      { frame: 'call #2 (User B)', bindings: [{ name: 'bucket', target: 'list@0x7f1a (SHARED!)', alert: true }] },
    ],
    heapNodes: [
      { id: 'fn', label: 'func@0x4a02', value: '__defaults__ = (list@0x7f1a,)', highlight: 'error' },
      { id: 'list', label: 'list@0x7f1a', value: "['login', 'checkout']", highlight: 'error' },
    ],
  },
  {
    stepTitle: 'Step 4 · None Sentinel Repair',
    activeLine: 1,
    summary: 'With bucket=None and `if bucket is None: bucket = []`, __defaults__ holds immutable None and every omitted call allocates its own isolated list.',
    stackFrames: [
      { frame: 'call #1 (User A)', bindings: [{ name: 'bucket', target: 'list@0x9100' }] },
      { frame: 'call #2 (User B)', bindings: [{ name: 'bucket', target: 'list@0x9240' }] },
    ],
    heapNodes: [
      { id: 'fn', label: 'func@0x4a02', value: '__defaults__ = (None,)', highlight: 'success' },
      { id: 'l1', label: 'list@0x9100', value: "['login']", highlight: 'success' },
      { id: 'l2', label: 'list@0x9240', value: "['checkout']", highlight: 'success' },
    ],
  },
];

const EVAL_CODE = [
  'golden_suite = [',
  "  ('refund_exclusion',  q1), # negation boundary",
  "  ('err_409_runbook',   q2), # exact error code",
  "  ('webhook_retries',   q3), # conceptual query",
  ']',
  'metrics = evaluate_retrieval(golden_suite, k=3)',
];

const EVAL_STEPS: TraceStep[] = [
  {
    stepTitle: 'Step 1 · Baseline (20% Overlap + Hybrid RRF)',
    activeLine: 2,
    summary: 'All 3 golden queries locate their exact answer at Rank #1 or #2: Recall@3 = 1.00, MRR = 0.83.',
    stackFrames: [
      { frame: 'Baseline Config', bindings: [{ name: 'overlap', target: '20% structural' }, { name: 'retriever', target: 'Hybrid RRF' }] },
    ],
    heapNodes: [
      { id: 'q1', label: 'q1 · refund_exclusion', value: 'Rank #1 (RR = 1.00)', highlight: 'success' },
      { id: 'q2', label: 'q2 · err_409_runbook', value: 'Rank #1 (RR = 1.00)', highlight: 'success' },
      { id: 'q3', label: 'q3 · webhook_retries', value: 'Rank #2 (RR = 0.50)', highlight: 'success' },
    ],
  },
  {
    stepTitle: 'Step 2 · Overlap Cut to 5% (Storage Optimization)',
    activeLine: 2,
    summary: 'q1 loses its exclusion qualifier across a boundary—dropping from Rank #1 down to Rank #3. Recall@3 still reads 1.00, hiding the damage!',
    stackFrames: [
      { frame: 'Candidate Config', bindings: [{ name: 'overlap', target: '5% (Regressed)', alert: true }, { name: 'Recall@3', target: '1.00 (Deceptive!)' }] },
    ],
    heapNodes: [
      { id: 'q1', label: 'q1 · refund_exclusion', value: 'Rank #3 (RR = 0.33)', highlight: 'error' },
      { id: 'q2', label: 'q2 · err_409_runbook', value: 'Rank #1 (RR = 1.00)', highlight: 'success' },
      { id: 'q3', label: 'q3 · webhook_retries', value: 'Rank #3 (RR = 0.33)', highlight: 'error' },
    ],
  },
  {
    stepTitle: 'Step 3 · MRR Regression Gate Fires in CI',
    activeLine: 6,
    summary: 'Recall@3 stayed at 1.00, but MRR dropped sharply from 0.83 to 0.55—blocking the bad deploy in 14 milliseconds before any user saw wrong answers.',
    stackFrames: [
      { frame: 'CI Gate Verdict', bindings: [{ name: 'Recall@3', target: '1.00 -> 1.00 (no signal)' }, { name: 'MRR@3', target: '0.83 -> 0.55 (BLOCKED)', alert: true }] },
    ],
    heapNodes: [
      { id: 'gate', label: 'Deterministic Gate', value: 'FAIL · MRR delta -0.28 exceeds -0.05 budget', highlight: 'error' },
    ],
  },
];

export interface ExecutionFrameTraceProps {
  title: string;
  mode: TraceMode;
  onStateChange?: (summary: string) => void;
}

export function ExecutionFrameTrace({ title, mode, onStateChange }: ExecutionFrameTraceProps) {
  const steps = mode === 'python_defaults' ? PYTHON_STEPS : EVAL_STEPS;
  const codeLines = mode === 'python_defaults' ? PYTHON_CODE : EVAL_CODE;
  const [stepIdx, setStepIdx] = useState(0);

  const current = steps[stepIdx] ?? steps[0]!;

  useEffect(() => {
    onStateChange?.(`${title}: ${current.stepTitle} — ${current.summary}`);
  }, [title, current.stepTitle, current.summary, onStateChange]);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <span className="sn-visual-kicker">
            {mode === 'python_defaults' ? 'Notional Machine · Stack Frames & Heap Memory' : 'Deterministic Eval Stepper'}
          </span>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <div className="sn-visual-presets" role="group" aria-label="Trace step controls">
          <button
            type="button"
            className="sn-chip-btn"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          >
            ← Prev Step
          </button>
          <span className="sn-step-counter sn-mono">
            {stepIdx + 1} / {steps.length}
          </span>
          <button
            type="button"
            className="sn-chip-btn is-active"
            disabled={stepIdx === steps.length - 1}
            onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
          >
            Next Step →
          </button>
        </div>
      </div>

      <div className="sn-trace-grid">
        <div className="sn-trace-code" aria-label="Synchronized source trace">
          {codeLines.map((line, i) => {
            const lineNum = i + 1;
            const isActive = lineNum === current.activeLine;
            return (
              <div key={lineNum} className={`sn-trace-line ${isActive ? 'is-active' : ''}`}>
                <span className="sn-line-num sn-mono">{lineNum}</span>
                <code className="sn-mono">{line || ' '}</code>
              </div>
            );
          })}
        </div>

        <div className="sn-trace-memory">
          <div className="sn-memory-col">
            <span className="sn-metric-label">
              {mode === 'python_defaults' ? 'Call Stack Frames' : 'Evaluation State'}
            </span>
            {current.stackFrames.map((sf) => (
              <div key={sf.frame} className="sn-memory-card">
                <div className="sn-memory-card-title">{sf.frame}</div>
                {sf.bindings.map((b) => (
                  <div key={b.name} className="sn-binding-row sn-mono">
                    <span>{b.name}</span>
                    <span className={b.alert ? 'sn-ink-error' : 'sn-ink-primary'}>→ {b.target}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="sn-memory-col">
            <span className="sn-metric-label">
              {mode === 'python_defaults' ? 'Heap Objects' : 'Query Ranks & Gate'}
            </span>
            {current.heapNodes.map((node) => (
              <div
                key={node.id}
                className={`sn-memory-card ${node.highlight ? `is-${node.highlight}` : ''}`}
              >
                <div className="sn-memory-card-title sn-mono">{node.label}</div>
                <div className="sn-memory-value sn-mono">{node.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="sn-visual-takeaway">
        <strong>{current.stepTitle}:</strong> {current.summary}
      </p>
    </figure>
  );
}
