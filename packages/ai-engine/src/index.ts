import type { ConceptNode, LearnerProfile } from '@nectar/schema';
export type { ConceptNode };

export const TUTOR_IDENTITY = {
  name: 'Nandini',
  role: 'Personal Mentor',
  forbiddenUiLabels: [
    'Socratic AI Tutor',
    'Active Companion',
    'AI-Native Studio',
    'AI Assistant',
  ],
} as const;

export type HintRung = 0 | 1 | 2 | 3 | 4;

export type TutorDirective =
  | 'conceptual_nudge'
  | 'narrow_scope'
  | 'worked_parallel_analogy'
  | 'direct_show_plus_transfer';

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
  tutorName: typeof TUTOR_IDENTITY.name;
  nextHintRung: HintRung;
  directive: TutorDirective;
  allowFullSolution: boolean;
  mustTriggerTransferVariant: boolean;
  isCuriosityDetour: boolean;
  maxSentences: number;
  guardrails: string[];
}

export interface NandiniReply {
  plan: TutorPlan;
  message: string;
  followUpSuggestion?: string;
  detourTitle?: string;
  transferPrompt?: string;
}

const ANSWER_DEMAND_RE = /\b(just give me|tell me|show me) the (answer|solution|code)\b/i;
const DETOUR_RE = /\b(why does|how does|what if|curious|unrelated|side question|connect to|contrast|javascript|java)\b/i;
const QUIZ_RE = /\b(quiz me|test me|blind check|recall check)\b/i;

/**
 * Deterministic Socratic State Machine powering Nandini.
 */
export function planTutorTurn(ctx: TutorTurnContext): TutorPlan {
  const demandsAnswer = ANSWER_DEMAND_RE.test(ctx.learnerMessage);
  const looksLikeDetour =
    DETOUR_RE.test(ctx.learnerMessage) && ctx.failedTestNames.length === 0 && !demandsAnswer;

  const backgroundHint =
    ctx.profile.domainBackgrounds.length > 0
      ? `CONTRASTIVE-BACKGROUND: Learner is familiar with [${ctx.profile.domainBackgrounds.join(', ')}]—use clean contrasts when helpful without talking down.`
      : null;

  if (looksLikeDetour) {
    return {
      tutorName: TUTOR_IDENTITY.name,
      nextHintRung: ctx.currentHintRung,
      directive: 'conceptual_nudge',
      allowFullSolution: false,
      mustTriggerTransferVariant: false,
      isCuriosityDetour: true,
      maxSentences: 5,
      guardrails: [
        `IDENTITY: Speak as ${TUTOR_IDENTITY.name}—lucid, warm, intellectually respectful, zero robotic AI buzzwords.`,
        'Answer the curiosity detour concisely and accurately at publishable-book clarity.',
        'Link back to the active concept in 1 sentence so the learner can return with zero friction.',
        ...(backgroundHint ? [backgroundHint] : []),
      ],
    };
  }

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
    `IDENTITY: Speak as ${TUTOR_IDENTITY.name}—lucid, respectful, colleague-to-colleague prose; never use generic AI filler.`,
    'ANTI-SYCOPHANCY: Never praise or validate incorrect reasoning; test flaws against concrete evidence.',
    `LIVE-CONTEXT: Ground your reply in active state (${ctx.activeWidgetSummary}).`,
    demandsAnswer && !allowFullSolution
      ? 'ANTI-SPOILER: Learner requested direct answer early—decline kindly and deliver the calibrated rung nudge instead.'
      : 'Keep tone calm, respectful, and intellectually honest.',
  ];

  if (backgroundHint) {
    guardrails.push(backgroundHint);
  }

  if (ctx.detectedMisconceptionId) {
    guardrails.push(`MISCONCEPTION-TARGET: Explicitly confront "${ctx.detectedMisconceptionId}" via a counter-example.`);
  }

  return {
    tutorName: TUTOR_IDENTITY.name,
    nextHintRung: nextRung,
    directive,
    allowFullSolution,
    mustTriggerTransferVariant: nextRung === 4,
    isCuriosityDetour: false,
    maxSentences: nextRung === 4 ? 5 : 3,
    guardrails,
  };
}

/**
 * Composes a crisp, publishable-clarity contextual coaching reply from Nandini
 * grounded directly in the active ConceptNode, live widget state, failing tests,
 * and learner backgrounds—working out of the box with zero API keys while remaining
 * ready to wrap an optional LLM provider under the exact same TutorPlan guardrails.
 */
export function composeNandiniReply(
  ctx: TutorTurnContext,
  concept: ConceptNode,
  referenceSnippet?: string
): NandiniReply {
  const plan = planTutorTurn(ctx);
  const primaryMisconception =
    concept.misconceptions.find((m) => m.id === ctx.detectedMisconceptionId) ?? concept.misconceptions[0];
  const reviewSeed = concept.reviewSeeds[0];
  const firstFailed = ctx.failedTestNames[0];

  // Active Study Mode: "Quiz me blind"
  if (QUIZ_RE.test(ctx.learnerMessage)) {
    const seed = concept.reviewSeeds[Math.min(ctx.currentHintRung, concept.reviewSeeds.length - 1)] ?? reviewSeed;
    return {
      plan: { ...plan, isCuriosityDetour: false },
      message: seed
        ? `Close the notes for a moment and test the invariant cold: ${seed.scenario}`
        : `Without looking back at the explanation, state the single core invariant behind ${concept.title} and name one case where it breaks.`,
      followUpSuggestion: 'Reply with your diagnosis—I will check it strictly against the underlying invariants.',
    };
  }

  // Curiosity Detour (preserves hint rung & allows 1-click return)
  if (plan.isCuriosityDetour) {
    const knowsJs = ctx.profile.domainBackgrounds.some((b) => /js|javascript|typescript/i.test(b));
    let body: string;

    if (/cosine|magnitude|angle/i.test(ctx.learnerMessage)) {
      body = `Cosine similarity divides the dot product by both vector lengths (‖A‖·‖B‖), projecting every embedding onto the unit sphere. Scaling a vector by 3× changes its Euclidean distance dramatically, yet its angle θ—and therefore cosine similarity—stays identical. Look back at ${ctx.activeWidgetSummary}: length vanishes, direction decides rank.`;
    } else if (/javascript|java|contrast/i.test(ctx.learnerMessage) || (knowsJs && /default|python|bucket/i.test(ctx.learnerMessage))) {
      body = `In JavaScript, default parameters like \`function f(bucket = [])\` re-evaluate freshly on every call. Python takes the opposite design: \`def\` is an executable statement that evaluates defaults once and caches them in \`func.__defaults__\`. When you step back into the lab, watch how \`bucket=None\` restores per-call isolation.`;
    } else if (/bm25|rrf|k=60|k = 60/i.test(ctx.learnerMessage)) {
      body = `The constant k = 60 dampens extreme rank-1 dominance. Without it (using 1/rank), a single #1 hit (1.0) would outweigh a document ranked #2 in both BM25 and dense vectors (0.5 + 0.5)—with k = 60, dual consensus (#2/#2 → 0.0323) cleanly outranks a noisy one-sided #1/#100 (0.0226).`;
    } else {
      body = `${primaryMisconception?.diagnosticCounterExample ?? concept.title} Watching that happen inside ${ctx.activeWidgetSummary} makes the boundary invariant tangible before returning to the main track.`;
    }

    return {
      plan,
      detourTitle: 'Curiosity Detour',
      message: body,
      followUpSuggestion: 'Return to lesson',
    };
  }

  // Turn 1 Anti-Spoiler or Rung 1 Conceptual Nudge
  if (plan.directive === 'conceptual_nudge') {
    const antiSpoilerLead = ANSWER_DEMAND_RE.test(ctx.learnerMessage)
      ? `I won't hand over the finished code on the first turn—spotting the broken invariant yourself is what makes it stick. `
      : '';
    const testHook = firstFailed
      ? `Look closely at the failing check \`${firstFailed}\` against ${ctx.activeWidgetSummary}. `
      : `Look at what just shifted inside ${ctx.activeWidgetSummary}. `;
    const counterHint = primaryMisconception
      ? `Ask yourself: ${primaryMisconception.whyTempting.replace(/\.$/, '')}—what concrete detail in the input disproves that assumption?`
      : `Which single boundary condition is currently violated?`;

    return {
      plan,
      message: `${antiSpoilerLead}${testHook}${counterHint}`,
      followUpSuggestion: 'Need me to narrow it to the exact line?',
    };
  }

  // Rung 2 Narrow Scope
  if (plan.directive === 'narrow_scope') {
    const focus = firstFailed
      ? `Isolate \`${firstFailed}\` first. `
      : `Zoom in on the single state transition shown in ${ctx.activeWidgetSummary}. `;
    const counter = primaryMisconception
      ? `Notice the counter-example: ${primaryMisconception.diagnosticCounterExample}`
      : `Check what happens at the boundary case before writing another line.`;
    return {
      plan,
      message: `${focus}${counter} Which single expression in your starter code breaks that invariant?`,
      followUpSuggestion: 'Ask for a parallel mini-example',
    };
  }

  // Rung 3 Worked Parallel Analogy
  if (plan.directive === 'worked_parallel_analogy') {
    const bridge = concept.crossDomainBridges[0]?.bridgeNote;
    const bridgeLine = bridge ? `Parallel mechanism: ${bridge} ` : '';
    return {
      plan,
      message: `${bridgeLine}Trace one tiny concrete input by hand before touching the rest of the function—verify what enters, what gets transformed at the boundary, and what returns. You are one step from the exact repair.`,
      followUpSuggestion: 'Show exact repair + fresh variant',
    };
  }

  // Rung 4 Direct Show + Mandatory Transfer Variant
  const codeBlock = referenceSnippet ? `\n\n\`\`\`python\n${referenceSnippet.trim()}\n\`\`\`` : '';
  return {
    plan,
    message: `Here is the exact repair so we don't spin in circles: ${primaryMisconception?.diagnosticCounterExample ?? concept.title}.${codeBlock}`,
    transferPrompt:
      reviewSeed?.scenario ??
      `Now prove the invariant transferred: describe a different input scenario where this exact failure would re-emerge.`,
  };
}
