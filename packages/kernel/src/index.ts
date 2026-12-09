import type { Course, ConceptMastery, LearnerProfile } from '@nectar/schema';

/**
 * Bayesian Knowledge Tracing (BKT) posterior update.
 * Untangles lucky guesses (pGuess) and careless slips (pSlip) from true competence.
 */
export interface BktParams {
  pTransit: number; // Probability of learning on this step
  pGuess: number;   // Probability of guessing right without mastery
  pSlip: number;    // Probability of slipping despite mastery
}

export const DEFAULT_BKT: BktParams = {
  pTransit: 0.25,
  pGuess: 0.2,
  pSlip: 0.1,
};

export function updateBktMastery(
  priorMastery: number,
  correct: boolean,
  params: BktParams = DEFAULT_BKT
): number {
  const { pTransit, pGuess, pSlip } = params;
  const pPrior = Math.max(0.01, Math.min(0.99, priorMastery));

  let posterior: number;
  if (correct) {
    const pObs = pPrior * (1 - pSlip) + (1 - pPrior) * pGuess;
    posterior = (pPrior * (1 - pSlip)) / pObs;
  } else {
    const pObs = pPrior * pSlip + (1 - pPrior) * (1 - pGuess);
    posterior = (pPrior * pSlip) / pObs;
  }

  const next = posterior + (1 - posterior) * pTransit;
  return Number(Math.max(0.01, Math.min(0.99, next)).toFixed(4));
}

/**
 * FSRS-inspired Memory Stability & Retrievability Scheduler.
 * Tracks difficulty (1..10), stability (days until 90% retention), and schedules
 * concept-varied refreshes right before forgetting (~90% target retrievability).
 */
export type RecallGrade = 'again' | 'hard' | 'good' | 'easy';

export function computeRetrievability(elapsedDays: number, stabilityDays: number): number {
  if (stabilityDays <= 0) return 0;
  // Power-law forgetting curve: R(t, S) = (1 + t / (9 * S))^-1 (90% at t = S)
  const r = Math.pow(1 + Math.max(0, elapsedDays) / (9 * stabilityDays), -1);
  return Number(Math.max(0, Math.min(1, r)).toFixed(4));
}

export function scheduleNextReview(
  current: ConceptMastery,
  grade: RecallGrade,
  now: Date = new Date()
): ConceptMastery {
  const prevS = Math.max(0.5, current.stabilityDays);
  const prevD = current.difficulty;

  let nextD = prevD;
  let nextS = prevS;

  switch (grade) {
    case 'again':
      nextD = Math.min(10, prevD + 1.2);
      nextS = Math.max(0.5, prevS * 0.35);
      break;
    case 'hard':
      nextD = Math.min(10, prevD + 0.4);
      nextS = prevS * 1.25;
      break;
    case 'good':
      nextD = Math.max(1, prevD - 0.15);
      nextS = prevS * (2.2 - (prevD - 1) * 0.08);
      break;
    case 'easy':
      nextD = Math.max(1, prevD - 0.6);
      nextS = prevS * (3.1 - (prevD - 1) * 0.09);
      break;
  }

  const roundedS = Number(Math.max(0.5, nextS).toFixed(2));
  const dueDate = new Date(now.getTime() + roundedS * 24 * 60 * 60 * 1000);

  return {
    ...current,
    pMastery: updateBktMastery(current.pMastery, grade !== 'again'),
    difficulty: Number(nextD.toFixed(2)),
    stabilityDays: roundedS,
    retrievability: 1,
    dueAtIso: dueDate.toISOString(),
  };
}

/**
 * Multi-Path Knowledge Graph Router.
 * Topologically orders concepts while respecting existing mastery and LearnerProfile goals.
 */
export interface LearningRecommendation {
  orderedConceptIds: string[];
  skippedMasteredIds: string[];
  dueForReviewIds: string[];
  recommendedDepth: LearnerProfile['defaultDepth'];
}

export function computeLearningPath(
  course: Course,
  profile: LearnerProfile,
  masteryMap: Record<string, ConceptMastery>,
  now: Date = new Date()
): LearningRecommendation {
  const masteryThreshold = profile.activeGoal === 'interview_or_exam_sprint' ? 0.8 : 0.88;
  const conceptById = new Map(course.concepts.map((c) => [c.id, c]));

  // Kahn's topological sort
  const inDegree = new Map<string, number>();
  const children = new Map<string, string[]>();
  for (const c of course.concepts) {
    inDegree.set(c.id, c.prerequisites.length);
    for (const p of c.prerequisites) {
      const list = children.get(p) ?? [];
      list.push(c.id);
      children.set(p, list);
    }
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const topo: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    topo.push(id);
    for (const child of children.get(id) ?? []) {
      const nextDeg = (inDegree.get(child) ?? 1) - 1;
      inDegree.set(child, nextDeg);
      if (nextDeg === 0) queue.push(child);
    }
  }

  const orderedConceptIds: string[] = [];
  const skippedMasteredIds: string[] = [];
  const dueForReviewIds: string[] = [];

  for (const id of topo) {
    if (!conceptById.has(id)) continue;
    const state = masteryMap[id];
    if (state) {
      const isDue = new Date(state.dueAtIso).getTime() <= now.getTime();
      if (isDue) dueForReviewIds.push(id);
      if (state.pMastery >= masteryThreshold && !isDue) {
        skippedMasteredIds.push(id);
        continue;
      }
    }
    orderedConceptIds.push(id);
  }

  const recommendedDepth =
    profile.activeGoal === 'interview_or_exam_sprint'
      ? 'systems'
      : profile.stage === 'undergrad' || profile.stage === 'high_school'
      ? 'foundational'
      : profile.defaultDepth;

  return {
    orderedConceptIds,
    skippedMasteredIds,
    dueForReviewIds,
    recommendedDepth,
  };
}
