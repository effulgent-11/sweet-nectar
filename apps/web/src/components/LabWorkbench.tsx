'use client';

import React, { useEffect, useState } from 'react';
import { runBrowserJsOrAudit, type LabExercise, type SandboxRunResult } from '@nectar/sandbox';

const RUNG_LABELS: Record<LabExercise['scaffoldingRung'], string> = {
  worked: 'Worked Example',
  faded: 'Faded Repair',
  debug_repair: 'Break-It & Fix-It Lab',
  milestone: 'Module Milestone',
  capstone: 'Capstone',
};

export interface LabWorkbenchProps {
  lab: LabExercise;
  onResultChange?: (result: SandboxRunResult) => void;
  onAskNandini?: (failedTests: string[]) => void;
}

export function LabWorkbench({ lab, onResultChange, onAskNandini }: LabWorkbenchProps) {
  const [code, setCode] = useState(lab.starterCode);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SandboxRunResult | null>(null);
  const [showRef, setShowRef] = useState(false);

  useEffect(() => {
    setCode(lab.starterCode);
    setResult(null);
    setShowRef(false);
  }, [lab.id, lab.starterCode]);

  const executeCode = async (sourceToRun: string) => {
    setRunning(true);
    try {
      let runRes: SandboxRunResult;
      if (lab.runtime === 'python') {
        const resp = await fetch('/api/sandbox', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lab, code: sourceToRun }),
        });
        runRes = (await resp.json()) as SandboxRunResult;
      } else {
        runRes = runBrowserJsOrAudit(lab, sourceToRun);
      }
      setResult(runRes);
      onResultChange?.(runRes);
    } finally {
      setRunning(false);
    }
  };

  const failedNames = result ? result.tests.filter((t) => !t.passed).map((t) => t.name) : [];

  return (
    <section className="sn-glass-panel sn-lab-workbench" aria-label={`Live practice lab: ${lab.id}`}>
      <div className="sn-lab-top">
        <div>
          <span className="sn-visual-kicker">
            Live Practice Lab · {RUNG_LABELS[lab.scaffoldingRung]} · {lab.runtime.toUpperCase()}
          </span>
          <h3 className="sn-visual-title" style={{ marginTop: 4 }}>
            {lab.prompt}
          </h3>
        </div>
        {result && (
          <span className={result.passed ? 'sn-badge-live' : 'sn-badge-queued'}>
            {result.passed
              ? `All ${result.tests.length} Tests Passed · ${result.durationMs}ms`
              : `${result.tests.filter((t) => t.passed).length}/${result.tests.length} Passing · ${result.durationMs}ms`}
          </span>
        )}
      </div>

      {lab.constraints.length > 0 && (
        <div className="sn-lab-constraints">
          {lab.constraints.map((c) => (
            <span key={c} className="sn-constraint-chip">
              {c}
            </span>
          ))}
        </div>
      )}

      <textarea
        id={`lab-editor-${lab.id}`}
        className="sn-code-editor"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        spellCheck={false}
        aria-label="Practice lab code editor"
      />

      <div className="sn-lab-actions">
        <div className="sn-lab-btn-group">
          <button
            type="button"
            id={`lab-run-${lab.id}`}
            className="sn-btn-primary"
            disabled={running}
            onClick={() => executeCode(code)}
          >
            {running ? 'Running...' : 'Run Tests'}
          </button>
          <button
            type="button"
            className="sn-btn-secondary"
            onClick={() => {
              setCode(lab.starterCode);
              setResult(null);
            }}
          >
            Reset Starter
          </button>
          <button
            type="button"
            className="sn-btn-ghost"
            onClick={() => setShowRef((v) => !v)}
          >
            {showRef ? 'Hide Reference' : 'Compare Reference'}
          </button>
        </div>

        {failedNames.length > 0 && onAskNandini && (
          <button
            type="button"
            className="sn-btn-secondary"
            onClick={() => onAskNandini(failedNames)}
          >
            Ask Nandini about failing check
          </button>
        )}
      </div>

      {showRef && (
        <div style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span className="sn-metric-label">Reference Implementation</span>
            <button
              type="button"
              id={`lab-apply-ref-${lab.id}`}
              className="sn-chip-btn"
              onClick={() => {
                setCode(lab.referenceCode);
                void executeCode(lab.referenceCode);
              }}
            >
              Load & Run Reference
            </button>
          </div>
          <pre
            className="sn-code-editor"
            style={{ minHeight: 'auto', margin: 0, overflowX: 'auto', whiteSpace: 'pre-wrap' }}
          >
            {lab.referenceCode}
          </pre>
        </div>
      )}

      {result && (
        <div className="sn-test-results" aria-live="polite">
          {result.tests.map((t) => (
            <div key={t.name} className={`sn-test-row ${t.passed ? 'is-pass' : 'is-fail'}`}>
              <strong className="sn-mono">
                {t.passed ? 'PASS' : 'FAIL'} · {t.name}
              </strong>
              <span>{t.detail}</span>
            </div>
          ))}
          {result.idiomFeedback.map((fb) => (
            <div
              key={fb.id}
              className={`sn-test-row ${fb.passed ? 'is-pass' : 'is-fail'}`}
              style={{ opacity: 0.94 }}
            >
              <strong className="sn-mono">{fb.passed ? 'CRAFT' : 'IDIOM'}</strong>
              <span>{fb.message}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
