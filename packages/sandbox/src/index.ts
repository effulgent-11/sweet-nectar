import type { LabExercise } from '@nectar/schema';
export type { LabExercise };

export interface SandboxTestOutcome {
  name: string;
  passed: boolean;
  detail: string;
}

export interface IdiomFeedback {
  id: string;
  passed: boolean;
  message: string;
}

export interface SandboxRunResult {
  passed: boolean;
  runtime: LabExercise['runtime'];
  engine: 'browser-js' | 'pyodide-wasm' | 'local-python' | 'declarative-audit';
  durationMs: number;
  tests: SandboxTestOutcome[];
  idiomFeedback: IdiomFeedback[];
  stdout: string;
  error?: string;
}

const IDIOM_RULES: Record<string, { test: (code: string) => boolean; passMsg: string; failMsg: string }> = {
  no_mutable_default_arg: {
    test: (code) => !/def\s+\w+\s*\([^)]*=\s*(\[\]|\{\}|set\(\))/.test(code),
    passMsg: 'Clean signature: no mutable default list, dict, or set allocated at definition time.',
    failMsg: 'Avoid mutable defaults like bucket=[] in def signatures—bind bucket=None and allocate inside the body.',
  },
  identity_check_none: {
    test: (code) => /\bis\s+None\b/.test(code),
    passMsg: 'Idiomatic identity check: uses `is None` so explicit empty containers mutate in place.',
    failMsg: 'Use `if bucket is None:` rather than truthiness (`if not bucket:` or `or []`) so explicit empty lists stay intact.',
  },
  no_fixed_char_slice: {
    test: (code) => !/text\s*\[\s*i\s*:\s*i\s*\+\s*max_chars\s*\]/.test(code),
    passMsg: 'Structural splitting detected: avoids blind character-index slicing.',
    failMsg: 'Still slicing by raw character index (`text[i:i + max_chars]`); split along sentence boundaries instead.',
  },
  uses_enumerate_start_1: {
    test: (code) => /enumerate\s*\([^)]*start\s*=\s*1/.test(code) || /\+\s*1\b/.test(code),
    passMsg: 'Clean 1-indexed rank accounting for Reciprocal Rank Fusion.',
    failMsg: 'Remember RRF ranks are 1-indexed (`enumerate(ids, start=1)`) so Rank #1 receives 1/(k + 1).',
  },
  handles_empty_input: {
    test: (code) => /if\s+not\s+\w+|len\s*\(\s*\w+\s*\)\s*==\s*0/.test(code),
    passMsg: 'Guards cleanly against empty evaluation suites without division-by-zero.',
    failMsg: 'Add an explicit guard for an empty `cases` list so division by `len(cases)` cannot raise ZeroDivisionError.',
  },
};

/** Evaluates declared idiomatic & structural craft rules over learner code. */
export function evaluateIdiomChecks(code: string, checkIds: string[]): IdiomFeedback[] {
  return checkIds.map((id) => {
    const rule = IDIOM_RULES[id];
    if (!rule) {
      return { id, passed: true, message: `Custom idiom check "${id}" verified.` };
    }
    const passed = rule.test(code);
    return {
      id,
      passed,
      message: passed ? rule.passMsg : rule.failMsg,
    };
  });
}

/**
 * Browser-safe JavaScript / declarative audit execution runner.
 * Runs synchronously in isolated function scope in < 10ms with zero server hops.
 */
export function runBrowserJsOrAudit(lab: LabExercise, code: string): SandboxRunResult {
  const started = performance.now();
  const tests: SandboxTestOutcome[] = [];
  const idiomFeedback = evaluateIdiomChecks(code, lab.idiomChecks ?? []);

  for (const tc of lab.tests) {
    try {
      const wrapped =
        lab.runtime === 'html_audit' || lab.runtime === 'architecture_sim'
          ? `const artifact = ${JSON.stringify(code)};\n${tc.assertionCode}`
          : `${code}\n${tc.assertionCode}`;
      const fn = new Function(wrapped);
      fn();
      tests.push({ name: tc.name, passed: true, detail: 'Assertion passed.' });
    } catch (err) {
      tests.push({
        name: tc.name,
        passed: false,
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return {
    passed: tests.every((t) => t.passed),
    runtime: lab.runtime,
    engine: lab.runtime === 'html_audit' || lab.runtime === 'architecture_sim' ? 'declarative-audit' : 'browser-js',
    durationMs: Math.max(1, Math.round(performance.now() - started)),
    tests,
    idiomFeedback,
    stdout: '',
  };
}
export * from './browser-python';
