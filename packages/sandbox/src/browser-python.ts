import type { LabExercise } from '@nectar/schema';
import { evaluateIdiomChecks, type SandboxRunResult } from './index';

/**
 * Runs a lab's Python in the learner's own browser: Pyodide in a Web Worker served from our origin
 * (apps/web/public/pyodide-worker.mjs). No code ever reaches a server. A run that takes too long
 * is stopped by terminating the worker, which is then recreated for the next run.
 */
let worker: Worker | null = null;
let seq = 0;

function getWorker(url: string): Worker {
  if (!worker) worker = new Worker(url, { type: 'module' });
  return worker;
}

export interface BrowserPythonOptions {
  workerUrl?: string;
  /** The first run also downloads and starts Python (about 10 MB), so the limit is generous. */
  timeoutMs?: number;
}

export function runPythonInBrowser(lab: LabExercise, code: string, opts: BrowserPythonOptions = {}): Promise<SandboxRunResult> {
  const url = opts.workerUrl ?? '/pyodide-worker.mjs';
  const timeoutMs = opts.timeoutMs ?? (worker ? 8000 : 45000);
  const w = getWorker(url);
  const id = ++seq;
  const idiomFeedback = evaluateIdiomChecks(code, lab.idiomChecks ?? []);
  const started = performance.now();
  return new Promise((resolve) => {
    const fail = (message: string): SandboxRunResult => ({
      passed: false,
      runtime: 'python',
      engine: 'pyodide-wasm',
      durationMs: Math.round(performance.now() - started),
      tests: lab.tests.map((t) => ({ name: t.name, passed: false, detail: message })),
      idiomFeedback,
      stdout: '',
      error: message,
    });
    const timer = setTimeout(() => {
      w.removeEventListener('message', onMessage);
      w.terminate();
      worker = null;
      resolve(fail(`Stopped after ${Math.round(timeoutMs / 1000)} seconds. Check for a loop that never ends.`));
    }, timeoutMs);
    function onMessage(ev: MessageEvent) {
      const r = ev.data as { id: number; ok: boolean; stdout: string; error?: string; tests: SandboxRunResult['tests']; durationMs: number };
      if (r.id !== id) return;
      clearTimeout(timer);
      w.removeEventListener('message', onMessage);
      resolve({
        passed: r.ok && r.tests.every((t) => t.passed),
        runtime: 'python',
        engine: 'pyodide-wasm',
        durationMs: r.durationMs,
        tests: r.tests,
        idiomFeedback,
        stdout: r.stdout,
        ...(r.error ? { error: r.error } : {}),
      });
    }
    w.addEventListener('message', onMessage);
    w.postMessage({ id, code, tests: lab.tests.map((t) => ({ name: t.name, assertionCode: t.assertionCode })) });
  });
}
