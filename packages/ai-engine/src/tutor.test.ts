import { describe, it, expect } from 'vitest';
import { composeNandiniReply, planTutorTurn, TUTOR_IDENTITY, type ConceptNode } from './index';
import type { LearnerProfile } from '@nectar/schema';

const sampleConcept: ConceptNode = {
  id: 'hybrid-retrieval-rrf',
  title: 'Dense vs. Lexical Signals & Reciprocal Rank Fusion',
  prerequisites: [],
  crossDomainBridges: [],
  misconceptions: [
    {
      id: 'm-dense-always',
      brokenModel: 'Dense vectors beat BM25 on every query.',
      whyTempting: 'Dense embeddings handle synonyms gracefully.',
      diagnosticCounterExample: 'ERR_409 scatters near ERR_404 and ERR_500 without BM25 lexical anchoring.',
    },
    {
      id: 'm-raw-sum',
      brokenModel: 'Adding raw BM25 and cosine scores merges lists cleanly.',
      whyTempting: 'Simple addition looks monotonic.',
      diagnosticCounterExample: 'BM25 scores reach 35 while cosine stays under 1.0, swamping semantic rank.',
    },
  ],
  reviewSeeds: [
    {
      id: 'r-cli-flag',
      scenario: 'Docs search misses exact CLI flag --no-verify-ssl. How does RRF with k=60 resolve it?',
      expectedInvariants: ['BM25 exact match', 'RRF rank fusion'],
    },
    {
      id: 'r-k-const',
      scenario: 'Why use k=60 instead of raw 1/rank in RRF?',
      expectedInvariants: ['dampens one-sided rank 1 dominance'],
    },
  ],
};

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

  it('supports 1-click blind recall quiz and Rung 4 repair + transfer prompt in composeNandiniReply', () => {
    const quiz = composeNandiniReply(
      {
        profile: engineerProfile,
        conceptId: sampleConcept.id,
        currentHintRung: 0,
        learnerMessage: 'Quiz me blind on this section',
        failedTestNames: [],
        activeWidgetSummary: '2D Retrieval Neighborhood',
      },
      sampleConcept
    );
    expect(quiz.message).toContain('--no-verify-ssl');

    const rung4 = composeNandiniReply(
      {
        profile: engineerProfile,
        conceptId: sampleConcept.id,
        currentHintRung: 3,
        learnerMessage: 'Still stuck',
        failedTestNames: ['exact_err_409_rescued'],
        activeWidgetSummary: 'Hybrid RRF Python Lab',
      },
      sampleConcept,
      'def fuse_rankings(a, b, k=60): ...'
    );
    expect(rung4.plan.allowFullSolution).toBe(true);
    expect(rung4.message).toContain('def fuse_rankings');
    expect(rung4.transferPrompt).toBeTruthy();
  });
});
