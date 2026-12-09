import { describe, it, expect } from 'vitest';
import { LearnerProfileSchema, ExhibitionScorecardSchema } from './index';

describe('@nectar/schema core contracts', () => {
  it('validates adaptive LearnerProfile across stages and goals', () => {
    const res = LearnerProfileSchema.safeParse({
      userId: 'u_01',
      stage: 'professional',
      activeGoal: 'interview_or_exam_sprint',
      defaultDepth: 'systems',
      tutorCadence: 'socratic_guide',
      domainBackgrounds: ['distributed_systems', 'python'],
    });
    expect(res.success).toBe(true);
  });

  it('enforces exactly 4 Red-Team Critics in ExhibitionScorecard', () => {
    const res = ExhibitionScorecardSchema.safeParse({
      targetId: 'ai-eng-m1',
      evaluatedAtIso: '2026-12-09T10:00:00.000Z',
      deterministicGatesPassed: true,
      critics: [
        { critic: 'human_learning', score: 9.4, blockingIssues: [], summary: 'Strong conceptual change arc.' },
        { critic: 'staff_domain_sme', score: 9.2, blockingIssues: [], summary: 'Accurate production retrieval math.' },
        { critic: 'visual_craft', score: 9.5, blockingIssues: [], summary: 'Crisp APCA-verified geometric visual.' },
        { critic: 'simulated_tutor', score: 9.1, blockingIssues: [], summary: 'Zero sycophancy across 6 turns.' },
      ],
      approvedForExhibition: true,
    });
    expect(res.success).toBe(true);
  });
});
