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

  it('routes Module 01 Lesson 2 curiosity prompt mentioning Python to subword tokenization (never bucket=[]) without burning hintRung', () => {
    const tokenConcept: ConceptNode = {
      id: 'subword-tokenization-budget',
      title: 'Subword Tokens, Byte Pair Encoding & Cost Budgets',
      prerequisites: ['five-layer-ai-system'],
      crossDomainBridges: [],
      misconceptions: [
        {
          id: 'mis-character-vision',
          brokenModel: 'Language models read input text one individual character at a time.',
          whyTempting: 'Models spell everyday prose accurately.',
          diagnosticCounterExample:
            "The word 'strawberry' enters the model as fused integer subword IDs such as ['str', 'aw', 'berry'].",
        },
      ],
      reviewSeeds: [
        {
          id: 'rev-ai-1-2-json',
          scenario: 'Production JSON logs expand from 1,000 words to 2,740 billed units. Explain why.',
          expectedInvariants: [
            'subword tokenizers split punctuation and keys into multiple tokens',
            'APIs bill subword tokens rather than whitespace words',
          ],
        },
      ],
    };

    const reply = composeNandiniReply(
      {
        profile: engineerProfile, // knows JavaScript — previously triggered Python hijack!
        conceptId: tokenConcept.id,
        currentHintRung: 1,
        learnerMessage:
          'Why do Large Language Models miscount the letter r in strawberry if they can write Python?',
        failedTestNames: [],
        activeWidgetSummary: 'BPE Tokenizer Inspector · Tokens=3',
      },
      tokenConcept
    );

    expect(reply.plan.mode).toBe('curiosity_detour');
    expect(reply.plan.isCuriosityDetour).toBe(true);
    expect(reply.plan.nextHintRung).toBe(1);
    expect(reply.message).toMatch(/subword|Byte Pair Encoding|strawberry/i);
    expect(reply.message).not.toMatch(/bucket|__defaults__|JavaScript/i);
  });

  it('matches all 5 Module 01 curiosity prompts as curiosity detours and handles depth-unpack requests', () => {
    const module01Cases: Array<{ id: string; title: string; prompt: string; mustMatch: RegExp }> = [
      {
        id: 'five-layer-ai-system',
        title: 'The Five-Layer AI System & Grounded Architecture',
        prompt:
          'Why does a Large Language Model need separate document and database layers around it?',
        mustMatch: /Layer 2|Live Tools|Verification/i,
      },
      {
        id: 'subword-tokenization-budget',
        title: 'Subword Tokens, Byte Pair Encoding & Cost Budgets',
        prompt:
          'Why do Large Language Models miscount the letter r in strawberry if they can write Python?',
        mustMatch: /Byte Pair Encoding|strawberry|subword/i,
      },
      {
        id: 'next-token-softmax-temperature',
        title: 'Next-Token Prediction, Softmax & Temperature',
        prompt: 'Why does setting temperature to 0 still let a model invent fake policies?',
        mustMatch: /logits|softmax|greedy/i,
      },
      {
        id: 'training-stages-and-chat-roles',
        title: 'Pre-Training, Supervised Fine-Tuning, Reinforcement Learning & Chat Roles',
        prompt:
          'Why does a pre-trained base model continue an FAQ list instead of answering my question?',
        mustMatch: /Pre-Training|Supervised Fine-Tuning|roles/i,
      },
      {
        id: 'stateless-context-and-attention',
        title: 'Stateless Context Windows, Finite Self-Attention & Contiguous Packing',
        prompt: 'Why not just paste every company document into a 200k-token context window?',
        mustMatch: /self-attention|stateless|Time to First Token/i,
      },
    ];

    for (const tc of module01Cases) {
      const concept: ConceptNode = {
        id: tc.id,
        title: tc.title,
        prerequisites: [],
        crossDomainBridges: [],
        misconceptions: [],
        reviewSeeds: [],
      };
      const reply = composeNandiniReply(
        {
          profile: engineerProfile,
          conceptId: concept.id,
          currentHintRung: 2,
          learnerMessage: tc.prompt,
          failedTestNames: [],
          activeWidgetSummary: 'Layer=1 · Mode=Live',
        },
        concept
      );
      expect(reply.plan.mode).toBe('curiosity_detour');
      expect(reply.plan.isCuriosityDetour).toBe(true);
      expect(reply.plan.nextHintRung).toBe(2);
      expect(reply.message).toMatch(tc.mustMatch);
      expect(reply.message).not.toMatch(/bucket=\[\]|__defaults__|Layer=1 · Mode=Live/i);

      const unpack = composeNandiniReply(
        {
          profile: engineerProfile,
          conceptId: concept.id,
          currentHintRung: 2,
          learnerMessage: `Walk me through "${tc.title}" at the systems level with a fresh concrete example.`,
          failedTestNames: ['some_failing_test'],
          activeWidgetSummary: 'Layer=1 · Mode=Live',
          isExplicitDetour: true,
          activeDepth: 'systems',
        },
        concept
      );
      expect(unpack.plan.mode).toBe('curiosity_detour');
      expect(unpack.plan.nextHintRung).toBe(2);
      expect(unpack.message).toMatch(/systems/i);
    }
  });

  it('grades "Quiz me blind" follow-up responses cleanly without leaking referenceCode or incrementing hintRung', () => {
    const clinicConcept: ConceptNode = {
      id: 'five-layer-ai-system',
      title: 'The Five-Layer AI System & Grounded Architecture',
      prerequisites: [],
      crossDomainBridges: [],
      misconceptions: [],
      reviewSeeds: [
        {
          id: 'rev-ai-1-1-clinic',
          scenario:
            'A clinic connects a standalone LLM to its portal and it invents Saturday slots. Identify the missing architectural layers.',
          expectedInvariants: [
            'context and documents layer supplies clinic hours and triage guidelines',
            'live tools layer queries real-time physician appointment schedules',
            'verification layer blocks ungrounded replies when evidence is absent',
          ],
        },
      ],
    };

    const secretCode = 'def verify_and_answer(query): return "SECRET_REFERENCE_IMPL"';

    const quizPrompt = composeNandiniReply(
      {
        profile: engineerProfile,
        conceptId: clinicConcept.id,
        currentHintRung: 1,
        learnerMessage: 'Quiz me blind on this concept',
        failedTestNames: ['missing_verification_gate'],
        activeWidgetSummary: 'Five-Layer Request Simulator',
      },
      clinicConcept,
      secretCode
    );

    expect(quizPrompt.plan.mode).toBe('transfer_quiz');
    expect(quizPrompt.plan.nextHintRung).toBe(1);
    expect(quizPrompt.quizSeed?.id).toBe('rev-ai-1-1-clinic');

    // Stop-word filler answer must NOT false-pass, must NOT leak referenceCode, and must NOT ask about starter code
    const fillerAttempt = composeNandiniReply(
      {
        profile: engineerProfile,
        conceptId: clinicConcept.id,
        currentHintRung: 1,
        learnerMessage: 'The model layer is missing data because the layer has missing data about the model.',
        failedTestNames: ['missing_verification_gate'],
        activeWidgetSummary: 'Five-Layer Request Simulator',
        pendingQuizSeed: quizPrompt.quizSeed,
      },
      clinicConcept,
      secretCode
    );

    expect(fillerAttempt.plan.mode).toBe('evaluate_blind_quiz');
    expect(fillerAttempt.plan.allowFullSolution).toBe(false);
    expect(fillerAttempt.plan.nextHintRung).toBe(1);
    expect(fillerAttempt.quizResolved).toBe(false);
    expect(fillerAttempt.message).not.toContain('SECRET_REFERENCE_IMPL');
    expect(fillerAttempt.message).not.toMatch(/starter code/i);

    // Accurate causal answer matching >= ceil(3/2) = 2 invariants resolves cleanly
    const strongAttempt = composeNandiniReply(
      {
        profile: engineerProfile,
        conceptId: clinicConcept.id,
        currentHintRung: 1,
        learnerMessage:
          'You need a context and documents layer for verified clinic hours, plus live tools to query real-time appointment schedules.',
        failedTestNames: ['missing_verification_gate'],
        activeWidgetSummary: 'Five-Layer Request Simulator',
        pendingQuizSeed: quizPrompt.quizSeed,
      },
      clinicConcept,
      secretCode
    );

    expect(strongAttempt.plan.mode).toBe('evaluate_blind_quiz');
    expect(strongAttempt.plan.allowFullSolution).toBe(false);
    expect(strongAttempt.plan.nextHintRung).toBe(1);
    expect(strongAttempt.quizResolved).toBe(true);
    expect(strongAttempt.message).not.toContain('SECRET_REFERENCE_IMPL');
    expect(strongAttempt.message).toMatch(/clinic hours|appointment schedules/i);
  });

  it('blocks Turn-1 answer demands in direct_coach cadence without leaking referenceCode', () => {
    const directProfile: LearnerProfile = {
      ...engineerProfile,
      tutorCadence: 'direct_coach',
    };
    const secretCode = 'def fuse_rankings(a, b, k=60): return "EXACT_SOLUTION"';

    const reply = composeNandiniReply(
      {
        profile: directProfile,
        conceptId: sampleConcept.id,
        currentHintRung: 0,
        learnerMessage: 'Just give me the answer',
        failedTestNames: ['dual_top2_beats_single_top1'],
        activeWidgetSummary: 'RRF=0.0323 · Top=ERR_409',
      },
      sampleConcept,
      secretCode
    );

    expect(reply.plan.nextHintRung).toBe(2);
    expect(reply.plan.directive).toBe('narrow_scope');
    expect(reply.plan.allowFullSolution).toBe(false);
    expect(reply.plan.guardrails.some((g) => g.includes('ANTI-SPOILER'))).toBe(true);
    expect(reply.message).toMatch(/won't hand over the finished code/i);
    expect(reply.message).not.toContain('EXACT_SOLUTION');
    expect(reply.message).not.toContain('RRF=0.0323 · Top=ERR_409');
  });

  it('actively confronts broken mental model assertions without sycophancy or robotic telemetry splicing', () => {
    const claims = [
      'Temperature 0 makes it truthful',
      'The model has a built-in fact checker',
      'It reads one letter at a time',
      'The API remembers previous messages automatically',
    ];

    for (const claim of claims) {
      const reply = composeNandiniReply(
        {
          profile: engineerProfile,
          conceptId: 'next-token-softmax-temperature',
          currentHintRung: 0,
          learnerMessage: claim,
          failedTestNames: [],
          activeWidgetSummary: 'T=0.0 · Top=90-day · Grounded=NO',
        },
        sampleConcept
      );

      expect(reply.message).not.toMatch(/great point|awesome|good intuition|spot on/i);
      expect(reply.message).not.toContain('Ask yourself:');
      expect(reply.message).not.toContain('T=0.0 · Top=90-day · Grounded=NO');
    }

    const nudge = composeNandiniReply(
      {
        profile: engineerProfile,
        conceptId: sampleConcept.id,
        currentHintRung: 0,
        learnerMessage: 'Give me a focused nudge',
        failedTestNames: [],
        activeWidgetSummary: 'T=0.0 · Top=90-day · Grounded=NO',
      },
      sampleConcept
    );
    expect(nudge.message).not.toContain('Ask yourself:');
    expect(nudge.message).not.toContain('T=0.0 · Top=90-day · Grounded=NO');
  });
});
