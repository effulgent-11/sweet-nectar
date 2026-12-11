/**
 * Permanent 7-Critic Blind Evaluation Council & Iterative Loop Contract.
 *
 * Every flagship course, module, or user-compiled course MUST pass:
 *   1. 100% Deterministic CI Gates (Schema, DAG, Anti-Slop, Real Code Execution, Chromium APCA/360px)
 *   2. ALL 7 Independent Blind Critics scoring >= 9.0 / 10 with ZERO blocking defects.
 *
 * Blindness invariant: No authoring agent may ever grade its own work.
 * Evaluators receive only the rendered artifacts, course JSON, visuals, labs, and research dossier—
 * never self-congratulatory authoring commentary or prior scores.
 */

export type BlindCriticId =
  | 'staff_domain_sme'
  | 'research_completeness_auditor'
  | 'first_time_beginner_learner'
  | 'curriculum_cognitive_architect'
  | 'publishable_book_editor'
  | 'visual_pedagogy_ux_critic'
  | 'adaptivity_lab_nandini_critic';

export type RepairOwnerAgent =
  | 'research-miner'
  | 'curriculum-cartographer'
  | 'pedagogy-architect'
  | 'editorial-writer'
  | 'visual-director'
  | 'lab-engineer'
  | 'nandini-runtime';

export interface BlindCriticSpec {
  id: BlindCriticId;
  title: string;
  persona: string;
  passingThreshold: number;
  coreQuestions: string[];
  automaticRejectTriggers: string[];
  defaultRepairOwner: RepairOwnerAgent;
}

export interface BlindCriticFinding {
  severity: 'blocking' | 'major' | 'minor';
  location: string;
  quoteOrEvidence: string;
  diagnosis: string;
  concreteFix: string;
  repairOwner: RepairOwnerAgent;
}

export interface BlindCriticVerdict {
  criticId: BlindCriticId;
  score: number; // 0.0 - 10.0
  passed: boolean;
  summary: string;
  findings: BlindCriticFinding[];
}

export interface BlindEvalIteration {
  iteration: number;
  deterministicGatesPassed: boolean;
  verdicts: BlindCriticVerdict[];
  meanScore: number;
  minScore: number;
  allPassed: boolean;
  blockingCount: number;
}

export const BLIND_EVAL_THRESHOLD = 9.0;
export const MAX_EVAL_LOOP_ITERATIONS = 4;

export const SEVEN_BLIND_CRITICS: BlindCriticSpec[] = [
  {
    id: 'staff_domain_sme',
    title: 'Critic 1 · Staff / Principal Domain SME',
    persona:
      'Staff/Principal practitioner in the target domain (e.g., Staff AI Engineer shipping production LLM systems, evals, RAG, agents, and serving infrastructure in 2026).',
    passingThreshold: BLIND_EVAL_THRESHOLD,
    coreQuestions: [
      'Is every technical explanation, numerical example, formula, and algorithm 100% accurate to real production systems in 2026?',
      'Are there any subtle technical lies, algorithm bait-and-switches (e.g., teaching greedy longest-match while calling it BPE), or hidden bugs in lab reference solutions (e.g., tie bugs, overflow bugs, non-contiguous history bugs)?',
      'Does the module build instincts that hold up in Staff engineering design reviews and real production outages?',
    ],
    automaticRejectTriggers: [
      'Any factually wrong algorithm, formula, acronym expansion, or production claim',
      'Reference code bug on realistic edge cases (ties, overflow, empty input, non-contiguous skips)',
      'Outdated 2022–2023 framing presented as 2026 best practice',
    ],
    defaultRepairOwner: 'lab-engineer',
  },
  {
    id: 'research_completeness_auditor',
    title: 'Critic 2 · Research & Syllabus Completeness Auditor',
    persona:
      'Independent curriculum researcher auditing the full course syllabus and module scope against canonical 2025–2026 books, papers, RFCs, open-source codebases, and practitioner postmortems.',
    passingThreshold: BLIND_EVAL_THRESHOLD,
    coreQuestions: [
      'Does the module cover every foundational mental model required before moving to the next module, without missing bedrock concepts (like LLM statelessness, message roles, or self-attention)?',
      'Is there zero duplication or gap between adjacent modules across the full course map?',
      'Are all quantitative claims, trade-offs, and industry patterns anchored in canonical primary authorities rather than vague blog folklore?',
    ],
    automaticRejectTriggers: [
      'Missing foundational prerequisite required by later lessons or modules',
      'Significant topic duplication across adjacent modules',
      'Uncited or fabricated quantitative statistics or benchmarks',
    ],
    defaultRepairOwner: 'research-miner',
  },
  {
    id: 'first_time_beginner_learner',
    title: 'Critic 3 · First-Time Beginner Learner (Zero-Jargon Empathy)',
    persona:
      'Bright newcomer with basic everyday software intuition and zero prior knowledge of this domain, reading strictly at default Foundational depth.',
    passingThreshold: BLIND_EVAL_THRESHOLD,
    coreQuestions: [
      'Is EVERY acronym expanded on first use (e.g., LLM, BPE, SFT, RL, TTFT, RAG) and every technical term earned through concrete intuition BEFORE it appears in a quiz, visual, or lab?',
      'Can a learner reading default Foundational + Applied depth solve 100% of every lab without peeking at Systems depth or Googling external formulas?',
      'Does every rendered label inside interactive visuals obey the same zero-jargon discipline as the main prose?',
    ],
    automaticRejectTriggers: [
      'Any forward-reference leak (using a term or concept taught in a later lesson)',
      'Any lab requiring math, data schemas, or APIs never taught in prose or default depth',
      'Any unexpanded acronym or insider shorthand dropped on a newcomer',
    ],
    defaultRepairOwner: 'editorial-writer',
  },
  {
    id: 'curriculum_cognitive_architect',
    title: 'Critic 4 · Curriculum & Cognitive Science Architect',
    persona:
      'Learning scientist applying Sweller CLT, 4C/ID, Kapur Productive Failure, Meyer & Land Threshold Concepts, and Knowledge Space Theory.',
    passingThreshold: BLIND_EVAL_THRESHOLD,
    coreQuestions: [
      'Does EVERY lesson own exactly ONE core mental model (zero compound "&" stapling two orthogonal topics together)?',
      'Is every Ask-Before-Show prediction truly spoiler-free (opening prose never eliminates distractors or echoes the answer) with length-balanced, genuinely tempting distractors?',
      'Does the module progress cleanly along the scaffolding ladder (faded -> debug_repair -> milestone) with multi-context transfer diversity?',
    ],
    automaticRejectTriggers: [
      'Two orthogonal concepts crammed into one lesson',
      'Spoiled prediction checkpoint where opening prose gives away the answer',
      'Prerequisite inversion across lessons or single-context surface overfitting',
    ],
    defaultRepairOwner: 'curriculum-cartographer',
  },
  {
    id: 'publishable_book_editor',
    title: 'Critic 5 · Publishable-Book Editorial & Voice Critic',
    persona:
      'Senior book editor holding prose to the bar of The Feynman Lectures, Bartosz Ciechanowski, Designing Data-Intensive Applications (Kleppmann), and Stripe Press.',
    passingThreshold: BLIND_EVAL_THRESHOLD,
    coreQuestions: [
      'Does the prose read calmly, lucidly, and patiently like a classic book—standing up on its own with concrete worked examples rather than thin 60-word widget captions?',
      'Is the text 100% free of LinkedIn/EdTech melodrama ("shocks", "magical", "chat toys", "birth stages"), ALL-CAPS shouting, exclamation marks, cheerleading feedback, and fourth-wall syllabus plugs?',
      'Do all three depth tiers deepen the exact same core mechanism cleanly without contradicting the heading?',
    ],
    automaticRejectTriggers: [
      'Theatrical hype, AI-slop clichés, ALL-CAPS emphasis, or cheerleader feedback',
      'Anthropomorphizing math/training pipelines ("birth stages", "reasoning engineer")',
      'Fragmented widget-caption prose with zero worked concrete traces',
    ],
    defaultRepairOwner: 'editorial-writer',
  },
  {
    id: 'visual_pedagogy_ux_critic',
    title: 'Critic 6 · Visual Pedagogy & Spatial Craft Critic',
    persona:
      'Interactive-essay designer holding visuals to Bartosz Ciechanowski, 3Blue1Brown, Bret Victor, and Mayer’s 12 Multimedia Principles.',
    passingThreshold: BLIND_EVAL_THRESHOLD,
    coreQuestions: [
      'Are the instruments genuine spatial SVG visualizations exposing the invisible mechanism (signal flows, attention beams, pairwise grids, glass-box math), rather than tabbed text cards?',
      'Are every count, curve coordinate, latency formula, and interactive state 100% mathematically consistent and bug-free?',
      'Do Light and Dark themes pass WCAG AA + APCA contrast with zero dimmed opacity: 0.45 states, zero overflow, and crisp side-by-side readability?',
    ],
    automaticRejectTriggers: [
      'Tabbed text card masquerading as an interactive diagram',
      'Any count mismatch, detached SVG curve point, contradictory toggle state, or broken algorithm visual',
      'Dimmed opacity < 0.6 cards, moving dashed arrows, or contrast/overflow failures',
    ],
    defaultRepairOwner: 'visual-director',
  },
  {
    id: 'adaptivity_lab_nandini_critic',
    title: 'Critic 7 · Adaptivity, Lab Realism & Nandini Mentor Critic',
    persona:
      'Intelligent Tutoring Systems & Engineering Pedagogy architect evaluating adaptive depth, realistic practice labs, misconception diagnosis, and live mentor readiness.',
    passingThreshold: BLIND_EVAL_THRESHOLD,
    coreQuestions: [
      'Do Foundational / Applied / Systems depth layers adapt cleanly for beginners, practitioners, and systems engineers without talking down or burying prerequisites?',
      'Does every starter lab compile cleanly, fail meaningfully on the core conceptual edge cases (never fake comments contradicting actual starter code), and map directly to declared misconceptions?',
      'Can Nandini observe live visual/lab state, coach through Rungs 1–4 without Turn-1 spoilers or sycophancy, and run cold FSRS-6 fresh-variant transfer checks?',
    ],
    automaticRejectTriggers: [
      'Lab description contradicts what starter code actually does',
      'Missing misconception mappings or trivial/verbatim FSRS review seeds',
      'Visuals failing to emit meaningful live state to Nandini or robotic tutor phrasing',
    ],
    defaultRepairOwner: 'nandini-runtime',
  },
];

export interface BlindEvalGateResult {
  passed: boolean;
  meanScore: number;
  minScore: number;
  failingCritics: BlindCriticId[];
  blockingFindings: BlindCriticFinding[];
  repairRoutes: Record<RepairOwnerAgent, BlindCriticFinding[]>;
  nextAction: 'PUBLISH' | 'LOOP_LOCALIZED_REPAIR' | 'ESCALATE_UPSTREAM';
}

export function evaluateBlindCouncilScorecard(
  iteration: number,
  deterministicGatesPassed: boolean,
  verdicts: BlindCriticVerdict[]
): BlindEvalGateResult {
  const verdictMap = new Map(verdicts.map((v) => [v.criticId, v]));
  const failingCritics: BlindCriticId[] = [];
  const blockingFindings: BlindCriticFinding[] = [];
  const repairRoutes: Record<RepairOwnerAgent, BlindCriticFinding[]> = {
    'research-miner': [],
    'curriculum-cartographer': [],
    'pedagogy-architect': [],
    'editorial-writer': [],
    'visual-director': [],
    'lab-engineer': [],
    'nandini-runtime': [],
  };

  let total = 0;
  let minScore = 10;

  for (const spec of SEVEN_BLIND_CRITICS) {
    const v = verdictMap.get(spec.id);
    if (!v) {
      failingCritics.push(spec.id);
      minScore = 0;
      const missing: BlindCriticFinding = {
        severity: 'blocking',
        location: spec.id,
        quoteOrEvidence: 'Critic verdict missing from scorecard.',
        diagnosis: `Mandatory blind critic "${spec.title}" did not submit an evaluation.`,
        concreteFix: 'Run all 7 independent blind critics before claiming readiness.',
        repairOwner: spec.defaultRepairOwner,
      };
      blockingFindings.push(missing);
      repairRoutes[spec.defaultRepairOwner].push(missing);
      continue;
    }

    total += v.score;
    if (v.score < minScore) minScore = v.score;

    const criticBlocking = v.findings.filter((f) => f.severity === 'blocking');
    if (v.score < spec.passingThreshold || criticBlocking.length > 0 || !v.passed) {
      failingCritics.push(spec.id);
    }

    for (const f of v.findings) {
      if (f.severity === 'blocking') blockingFindings.push(f);
      if (f.severity === 'blocking' || f.severity === 'major') {
        repairRoutes[f.repairOwner].push(f);
      }
    }
  }

  const meanScore = Number((total / SEVEN_BLIND_CRITICS.length).toFixed(2));
  const passed =
    deterministicGatesPassed &&
    failingCritics.length === 0 &&
    blockingFindings.length === 0 &&
    minScore >= BLIND_EVAL_THRESHOLD;

  const nextAction: BlindEvalGateResult['nextAction'] = passed
    ? 'PUBLISH'
    : iteration >= MAX_EVAL_LOOP_ITERATIONS
      ? 'ESCALATE_UPSTREAM'
      : 'LOOP_LOCALIZED_REPAIR';

  return {
    passed,
    meanScore,
    minScore,
    failingCritics,
    blockingFindings,
    repairRoutes,
    nextAction,
  };
}
