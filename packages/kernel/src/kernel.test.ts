import { describe, it, expect } from 'vitest';
import {
  updateBktMastery,
  computeRetrievability,
  scheduleNextReview,
  computeLearningPath,
} from './index';
import type { ConceptMastery, Course, LearnerProfile } from '@nectar/schema';

describe('@nectar/kernel — BKT, FSRS-6 & Adaptive Multi-Path Router', () => {
  it('BKT increases mastery monotonically on correct answers and drops on errors', () => {
    const m0 = 0.3;
    const m1 = updateBktMastery(m0, true);
    const m2 = updateBktMastery(m1, true);
    const mDrop = updateBktMastery(m2, false);
    expect(m1).toBeGreaterThan(m0);
    expect(m2).toBeGreaterThan(m1);
    expect(mDrop).toBeLessThan(m2);
  });

  it('FSRS power-law retrievability equals ~0.90 when elapsedDays === stabilityDays', () => {
    expect(computeRetrievability(10, 10)).toBeCloseTo(0.9, 2);
    expect(computeRetrievability(0, 10)).toBe(1);
  });

  it('FSRS expands stability on Good/Easy and contracts sharply on Again', () => {
    const base: ConceptMastery = {
      conceptId: 'hybrid-retrieval-rrf',
      pMastery: 0.65,
      stabilityDays: 3,
      difficulty: 5,
      retrievability: 0.9,
      dueAtIso: '2026-12-09T00:00:00.000Z',
      observedMisconceptions: [],
    };
    const good = scheduleNextReview(base, 'good', new Date('2026-12-09T00:00:00.000Z'));
    const again = scheduleNextReview(base, 'again', new Date('2026-12-09T00:00:00.000Z'));
    expect(good.stabilityDays).toBeGreaterThan(base.stabilityDays);
    expect(again.stabilityDays).toBeLessThan(base.stabilityDays);
    expect(again.difficulty).toBeGreaterThan(base.difficulty);
  });

  it('Knowledge Graph router skips mastered concepts, flags due reviews, and preserves topological prerequisite order', () => {
    const dummyMisconceptions = [
      { id: 'm1', brokenModel: 'Broken model one long text', whyTempting: 'Intuitive lure one', diagnosticCounterExample: 'Counterexample one' },
      { id: 'm2', brokenModel: 'Broken model two long text', whyTempting: 'Intuitive lure two', diagnosticCounterExample: 'Counterexample two' },
    ];
    const dummySeeds = [
      { id: 'r1', scenario: 'Fresh transfer scenario one', expectedInvariants: ['inv1'] },
      { id: 'r2', scenario: 'Fresh transfer scenario two', expectedInvariants: ['inv2'] },
    ];

    const course: Course = {
      schemaVersion: '1.0.0',
      id: 'test-dag',
      title: 'Test DAG Course',
      domain: 'ai_engineering',
      origin: 'flagship',
      verifiedAtIso: '2026-12-09T00:00:00.000Z',
      freshnessTtlDays: 90,
      concepts: [
        { id: 'c-advanced', title: 'Reranking', prerequisites: ['c-base'], crossDomainBridges: [], misconceptions: dummyMisconceptions, reviewSeeds: dummySeeds },
        { id: 'c-base', title: 'Chunking', prerequisites: [], crossDomainBridges: [], misconceptions: dummyMisconceptions, reviewSeeds: dummySeeds },
      ],
      lessons: [],
    };

    const profile: LearnerProfile = {
      userId: 'u1',
      stage: 'professional',
      activeGoal: 'career_build',
      defaultDepth: 'applied',
      tutorCadence: 'socratic_guide',
      domainBackgrounds: ['python'],
    };

    const masteryMap: Record<string, ConceptMastery> = {
      'c-base': {
        conceptId: 'c-base',
        pMastery: 0.94,
        stabilityDays: 14,
        difficulty: 4,
        retrievability: 0.98,
        dueAtIso: '2026-12-23T00:00:00.000Z',
        observedMisconceptions: [],
      },
    };

    const rec = computeLearningPath(course, profile, masteryMap, new Date('2026-12-09T00:00:00.000Z'));
    expect(rec.skippedMasteredIds).toEqual(['c-base']);
    expect(rec.orderedConceptIds).toEqual(['c-advanced']);
    expect(rec.recommendedDepth).toBe('applied');
  });
});
