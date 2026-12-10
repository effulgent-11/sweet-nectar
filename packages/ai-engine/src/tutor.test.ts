import { describe, it, expect } from 'vitest';
import { planTutorTurn, TUTOR_IDENTITY } from './index';
import type { LearnerProfile } from '@nectar/schema';

const engineerProfile: LearnerProfile = {
  userId: 'u_eng',
  stage: 'professional',
  activeGoal: 'career_build',
  defaultDepth: 'applied',
  tutorCadence: 'socratic_guide',
  domainBackgrounds: ['javascript'],
};

describe('@nectar/ai-engine — Nandini Guardrails', () => {
  it('locks Nandini persona and forbids clunky AI buzzword UI labels', () => {
    expect(TUTOR_IDENTITY.name).toBe('Nandini');
    expect(TUTOR_IDENTITY.forbiddenUiLabels).toContain('Socratic AI Tutor');
    expect(TUTOR_IDENTITY.forbiddenUiLabels).toContain('Active Companion');
  });

  it('refuses to spoil the full answer on Turn 1 even when learner demands it', () => {
    const plan = planTutorTurn({
      profile: engineerProfile,
      conceptId: 'hybrid-retrieval-rrf',
      currentHintRung: 0,
      learnerMessage: 'Just give me the answer please',
      failedTestNames: ['dual_top2_beats_single_top1'],
      activeWidgetSummary: 'Python RRF lab, 1/2 tests passing',
    });
    expect(plan.tutorName).toBe('Nandini');
    expect(plan.allowFullSolution).toBe(false);
    expect(plan.nextHintRung).toBe(1);
    expect(plan.directive).toBe('conceptual_nudge');
    expect(plan.guardrails.some((g) => g.includes('ANTI-SPOILER'))).toBe(true);
    expect(plan.guardrails.some((g) => g.includes('CONTRASTIVE-BACKGROUND') && g.includes('javascript'))).toBe(true);
  });

  it('prevents infinite Socratic loops by revealing clearly at Rung 4 with mandatory transfer variant', () => {
    const plan = planTutorTurn({
      profile: engineerProfile,
      conceptId: 'python-mutable-defaults',
      currentHintRung: 3,
      learnerMessage: 'Still stuck on why bucket keeps previous events',
      failedTestNames: ['isolated_default_calls'],
      activeWidgetSummary: 'Python Stack/Heap Tracer, call #2',
    });
    expect(plan.tutorName).toBe('Nandini');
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
    expect(plan.tutorName).toBe('Nandini');
    expect(plan.isCuriosityDetour).toBe(true);
    expect(plan.nextHintRung).toBe(1);
  });
});
