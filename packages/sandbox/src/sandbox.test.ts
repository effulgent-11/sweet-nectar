import { describe, it, expect } from 'vitest';
import { evaluateIdiomChecks, runBrowserJsOrAudit, type LabExercise } from './index';

describe('@nectar/sandbox — Idiom Analyzer & Browser Runner', () => {
  it('flags mutable Python default args and approves the None sentinel pattern', () => {
    const buggy = evaluateIdiomChecks('def append_event(e, bucket=[]):\n    bucket.append(e)\n    return bucket', [
      'no_mutable_default_arg',
      'identity_check_none',
    ]);
    expect(buggy[0]?.passed).toBe(false);
    expect(buggy[1]?.passed).toBe(false);

    const clean = evaluateIdiomChecks(
      'def append_event(e, bucket=None):\n    if bucket is None:\n        bucket = []\n    bucket.append(e)\n    return bucket',
      ['no_mutable_default_arg', 'identity_check_none']
    );
    expect(clean.every((c) => c.passed)).toBe(true);
  });

  it('executes deterministic JS assertions in-browser and distinguishes failing starter vs. passing fix', () => {
    const lab: LabExercise = {
      id: 'js-sum',
      scaffoldingRung: 'debug_repair',
      runtime: 'javascript',
      prompt: 'Fix add(a, b) to return the sum of a and b.',
      starterCode: 'function add(a, b) { return a - b; }',
      referenceCode: 'function add(a, b) { return a + b; }',
      tests: [{ name: 'adds_positive', assertionCode: 'if (add(2, 3) !== 5) throw new Error("Expected 5");' }],
      constraints: [],
      idiomChecks: [],
    };

    const failRes = runBrowserJsOrAudit(lab, lab.starterCode);
    expect(failRes.passed).toBe(false);
    expect(failRes.tests[0]?.detail).toContain('Expected 5');

    const passRes = runBrowserJsOrAudit(lab, lab.referenceCode);
    expect(passRes.passed).toBe(true);
  });
});
