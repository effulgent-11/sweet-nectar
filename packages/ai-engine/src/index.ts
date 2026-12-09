import type { LearnerProfile } from '@nectar/schema';

export type HintRung = 0 | 1 | 2 | 3 | 4;

export type TutorDirective =
  | 'conceptual_nudge'        // Rung 1: point attention to the live symptom
  | 'narrow_scope'            // Rung 2: isolate the specific line/parameter
  | 'worked_parallel_analogy' // Rung 3: parallel mini-example or partial step
  | 'direct_show_plus_transfer'; // Rung 4: crisp demonstration + immediate variant (prevents infinite Socratic loop!)

export interface TutorTurnContext {
  profile: LearnerProfile;
  conceptId: string;
  currentHintRung: HintRung;
  learnerMessage: string;
  failedTestNames: string[];
  activeWidgetSummary: string;
  detectedMisconceptionId?: string;
}

export interface TutorPlan {
  nextHintRung: HintRung;
  directive: TutorDirective;
  allowFullSolution: boolean;
  mustTriggerTransferVariant: boolean;
  isCuriosityDetour: boolean;
  maxSentences: number;
  guardrails: string[];
}

const ANSWER_DEMAND_RE = /\b(just give me|tell me|show me) the (answer|solution|code)\b/i;
const DETOUR_RE = /\b(why does|how does|what if|curious|unrelated|side question|connect to)\b/i;

/**
 * Deterministic Socratic State Machine.
 * Prevents naive LLM tutor failure modes:
 *  - Never dumps the full answer on Turn 1 even if the learner demands it.
 *  - Never traps learners in infinite Socratic loops (caps at Rung 4 -> Clear Show + Fresh Variant).
 *  - Routes genuine curiosity tangents into inline Curiosity Detours without advancing hint frustration.
 */
export function planTutorTurn(ctx: TutorTurnContext): TutorPlan {
  const demandsAnswer = ANSWER_DEMAND_RE.test(ctx.learnerMessage);
  const looksLikeDetour =
    DETOUR_RE.test(ctx.learnerMessage) && ctx.failedTestNames.length === 0 && !demandsAnswer;

  if (looksLikeDetour) {
    return {
      nextHintRung: ctx.currentHintRung,
      directive: 'conceptual_nudge',
      allowFullSolution: false,
      mustTriggerTransferVariant: false,
      isCuriosityDetour: true,
      maxSentences: 5,
      guardrails: [
        'Answer the curiosity detour concisely and accurately.',
        'Link back to the active concept in 1 sentence so the learner can return with zero friction.',
      ],
    };
  }

  // Advance rung cleanly; Direct Coach profile reaches worked analogy 1 step sooner
  const step = ctx.profile.tutorCadence === 'direct_coach' && ctx.currentHintRung === 0 ? 2 : 1;
  const nextRung = Math.min(4, ctx.currentHintRung + step) as HintRung;

  const directiveMap: Record<Exclude<HintRung, 0>, TutorDirective> = {
    1: 'conceptual_nudge',
    2: 'narrow_scope',
    3: 'worked_parallel_analogy',
    4: 'direct_show_plus_transfer',
  };

  const directive = directiveMap[nextRung === 0 ? 1 : nextRung];
  const allowFullSolution = nextRung === 4;

  const guardrails = [
    'ANTI-SYCOPHANCY: Never praise or validate incorrect reasoning; test flaws against concrete evidence.',
    `LIVE-CONTEXT: Ground your reply in active state (${ctx.activeWidgetSummary}).`,
    demandsAnswer && !allowFullSolution
      ? 'ANTI-SPOILER: Learner requested direct answer early—decline kindly and deliver the calibrated rung nudge instead.'
      : 'Keep tone calm, respectful, and colleague-to-colleague.',
  ];

  if (ctx.detectedMisconceptionId) {
    guardrails.push(`MISCONCEPTION-TARGET: Explicitly confront "${ctx.detectedMisconceptionId}" via a counter-example.`);
  }

  return {
    nextHintRung: nextRung,
    directive,
    allowFullSolution,
    mustTriggerTransferVariant: nextRung === 4,
    isCuriosityDetour: false,
    maxSentences: nextRung === 4 ? 5 : 3,
    guardrails,
  };
}
