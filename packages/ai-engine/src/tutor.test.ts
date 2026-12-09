import { describe, it, expect } from 'vitest';
import { planTutorTurn } from './index';
import type { LearnerProfile } from '@nectar/schema';

const engineerProfile: LearnerProfile = {
  userId: 'u_eng',
  stage: 'professional',
  activeGoal: 'career_build',
  defaultDepth: 'applied',
  tutorCadence: 'socratic_guide',
  domainBackgrounds: ['python'],
};

describe('@nectar/ai-engine — Socratic Tutor Guardrails', () => {
  it('refuses to spoil the full answer on Turn 1 even when learner demands it', () => {
    const plan = planTutorTurn({
      profile: engineerProfile,
      conceptId: 'hybrid-retrieval-rrf',
      currentHintRung: 0,
      learnerMessage: 'Just give me the answer please',
      failedTestNames: ['dual_top2_beats_single_top1'],
      activeWidgetSummary: 'Python RRF lab, 1/2 tests passing',
    });
    expect(plan.allowFullSolution).toBe(false);
    expect(plan.nextHintRung).toBe(1);
    expect(plan.directive).toBe('conceptual_nudge');
    expect(plan.guardrails.some((g) => g.includes('ANTI-SPOILER'))).toBe(true);
  });

  it('prevents infinite Socratic loops by revealing clearly at Rung 4 with mandatory transfer variant', () => {
    const plan = planTutorTurn({
      profile: engineerProfile,
      conceptId: 'hybrid-retrieval-rrf',
      currentHintRung: 3,
      learnerMessage: 'Still stuck on combining BM25 and Vector ranks',
      failedTestNames: ['dual_top2_beats_single_top1'],
      activeWidgetSummary: 'Python RRF lab, 1/2 tests passing',
    });
    expect(plan.nextHintRung).toBe(4);
    expect(plan.directive).toBe('direct_show_plus_transfer');
    expect(plan.allowFullSolution).toBe(true);
    expect(plan.mustTriggerTransferVariant).toBe(true);
  });

  it('routes tangent questions cleanly into Curiosity Detours without burning hint rungs', () => {
    const plan = planTutorTurn({
      profile: engineerProfile,
      conceptId: 'hybrid-retrieval-rrf',
      currentHintRung: 1,
      learnerMessage: 'Wait, why does cosine similarity ignore vector magnitude?',
      failedTestNames: [],
      activeWidgetSummary: '2D Embedding Geometry canvas',
    });
    expect(plan.isCuriosityDetour).toBe(true);
    expect(plan.nextHintRung).toBe(1);
  });
});
