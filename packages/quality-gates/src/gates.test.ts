import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { lintCourse } from './index';

const fixturesDir = path.resolve(process.cwd(), 'fixtures');

function loadFixture(name: string) {
  return JSON.parse(fs.readFileSync(path.join(fixturesDir, name), 'utf-8'));
}

describe('Self-Governing Quality Machine (@nectar/quality-gates)', () => {
  for (const domainFile of [
    'ai-engineering-sample.json',
    'system-design-sample.json',
    'dsa-sample.json',
    'seo-sample.json',
    'python-language-sample.json',
  ]) {
    it(`PASSES golden flagship fixture across all deterministic + execution gates: ${domainFile}`, () => {
      const report = lintCourse(loadFixture(domainFile));
      expect(report.violations, JSON.stringify(report.violations, null, 2)).toEqual([]);
      expect(report.passed).toBe(true);
    });
  }

  it('REJECTS bad AI slop fixture automatically across cycle, cliché, prose ceiling, citation, order, visual, and transfer gates', () => {
    const report = lintCourse(loadFixture('bad-ai-slop-fixture.json'));
    expect(report.passed).toBe(false);
    const codes = new Set(report.violations.map((v) => v.code));
    expect(codes.has('DAG_CYCLE_DETECTED')).toBe(true);
    expect(codes.has('EDITORIAL_BANNED_CLICHE')).toBe(true);
    expect(codes.has('LAW_1_2_PROSE_CEILING')).toBe(true);
    expect(codes.has('EPISTEMIC_MISSING_CITATION')).toBe(true);
    expect(codes.has('LAW_3_2_ASK_AFTER_SHOW')).toBe(true);
    expect(codes.has('MISSING_VISUAL_REPRESENTATION')).toBe(true);
    expect(codes.has('LAW_5_1_MISSING_TRANSFER_CHECK')).toBe(true);
  });
});
