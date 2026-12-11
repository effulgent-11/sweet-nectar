import { describe, expect, it } from 'vitest';
import {
  BLIND_EVAL_THRESHOLD,
  SEVEN_BLIND_CRITICS,
  evaluateBlindCouncilScorecard,
  type BlindCriticVerdict,
} from './blind-eval-rubric.js';

function makePassingVerdicts(): BlindCriticVerdict[] {
  return SEVEN_BLIND_CRITICS.map((spec) => ({
    criticId: spec.id,
    score: 9.2,
    passed: true,
    summary: `${spec.title} verified cleanly.`,
    findings: [],
  }));
}

describe('7-Critic Blind Evaluation Council & Loop Gate', () => {
  it('defines all 7 mandatory blind critics including Staff Domain SME, Research Auditor, and Adaptivity/Nandini', () => {
    expect(SEVEN_BLIND_CRITICS).toHaveLength(7);
    const ids = SEVEN_BLIND_CRITICS.map((c) => c.id);
    expect(ids).toContain('staff_domain_sme');
    expect(ids).toContain('research_completeness_auditor');
    expect(ids).toContain('first_time_beginner_learner');
    expect(ids).toContain('curriculum_cognitive_architect');
    expect(ids).toContain('publishable_book_editor');
    expect(ids).toContain('visual_pedagogy_ux_critic');
    expect(ids).toContain('adaptivity_lab_nandini_critic');
  });

  it('publishes only when deterministic gates pass AND all 7 critics score >= 9.0 with 0 blocking defects', () => {
    const res = evaluateBlindCouncilScorecard(1, true, makePassingVerdicts());
    expect(res.passed).toBe(true);
    expect(res.nextAction).toBe('PUBLISH');
    expect(res.minScore).toBeGreaterThanOrEqual(BLIND_EVAL_THRESHOLD);
    expect(res.failingCritics).toHaveLength(0);
  });

  it('loops localized repair if even ONE critic (e.g., Staff Domain SME) scores < 9.0 or flags a blocking finding', () => {
    const verdicts = makePassingVerdicts();
    verdicts[0] = {
      criticId: 'staff_domain_sme',
      score: 8.4,
      passed: false,
      summary: 'Tie-logit sum bug in softmax reference code.',
      findings: [
        {
          severity: 'blocking',
          location: 'lessons.l3.lab',
          quoteOrEvidence: '[1.0 if x == best else 0.0 for x in logits]',
          diagnosis: 'Sums to 2.0 on tied maximum logits.',
          concreteFix: 'Select single argmax index so greedy probabilities sum strictly to 1.0.',
          repairOwner: 'lab-engineer',
        },
      ],
    };

    const res = evaluateBlindCouncilScorecard(1, true, verdicts);
    expect(res.passed).toBe(false);
    expect(res.nextAction).toBe('LOOP_LOCALIZED_REPAIR');
    expect(res.failingCritics).toContain('staff_domain_sme');
    expect(res.repairRoutes['lab-engineer']).toHaveLength(1);
  });

  it('fails closed if any of the 7 critics is omitted from the scorecard', () => {
    const partial = makePassingVerdicts().slice(1); // omit Staff Domain SME
    const res = evaluateBlindCouncilScorecard(1, true, partial);
    expect(res.passed).toBe(false);
    expect(res.failingCritics).toContain('staff_domain_sme');
    expect(res.blockingFindings).toHaveLength(1);
  });
});
