import { z } from 'zod';

// ==================== 1. ADAPTIVE LEARNER PROFILE & MASTERY STATE ====================

export const LearnerStageSchema = z.enum([
  'high_school',
  'undergrad',
  'postgrad',
  'professional',
  'self_learner',
  'young_learner', // Horizon 3 extensibility
]);

export const LearnerGoalSchema = z.enum([
  'deep_mastery',
  'career_build',
  'interview_or_exam_sprint',
  'quick_reference',
  'curiosity_hobby',
]);

export const DepthTierSchema = z.enum(['foundational', 'applied', 'systems']);

export const LearnerProfileSchema = z.object({
  userId: z.string().min(1),
  stage: LearnerStageSchema,
  activeGoal: LearnerGoalSchema,
  defaultDepth: DepthTierSchema,
  tutorCadence: z.enum(['socratic_guide', 'direct_coach']),
  domainBackgrounds: z.array(z.string()).default([]),
});

export const ConceptMasterySchema = z.object({
  conceptId: z.string().min(1),
  // Bayesian Knowledge Tracing (BKT)
  pMastery: z.number().min(0).max(1),
  // FSRS-6 Memory Scheduling State
  stabilityDays: z.number().min(0),
  difficulty: z.number().min(1).max(10),
  retrievability: z.number().min(0).max(1),
  dueAtIso: z.string().datetime(),
  observedMisconceptions: z.array(z.string()).default([]),
});

// ==================== 2. SOURCE CITATIONS & DOMAIN EPISTEMOLOGY ====================

export const DomainKindSchema = z.enum([
  'ai_engineering',
  'system_design',
  'dsa',
  'seo',
  'programming_languages',
  'sciences',
  'human_languages',
  'arts_music',
  'hobbies',
  'custom_material',
]);

export const SourceCitationSchema = z.object({
  sourceId: z.string().min(1),
  sourceType: z.enum(['topic', 'pdf', 'url', 'youtube', 'github_repo', 'markdown']),
  locator: z.string().min(1), // e.g., "page 14", "src/retriever.py#L42-L68", "04:12"
  quote: z.string().min(5),
});

// ==================== 3. KNOWLEDGE GRAPH & MISCONCEPTION MODEL ====================

export const MisconceptionSchema = z.object({
  id: z.string().min(1),
  brokenModel: z.string().min(10),
  whyTempting: z.string().min(10),
  diagnosticCounterExample: z.string().min(10),
});

export const ReviewPromptSeedSchema = z.object({
  id: z.string().min(1),
  scenario: z.string().min(15),
  expectedInvariants: z.array(z.string().min(3)).min(1),
});

export const ConceptNodeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(2),
  prerequisites: z.array(z.string()).default([]),
  crossDomainBridges: z
    .array(
      z.object({
        targetDomain: DomainKindSchema,
        targetConceptId: z.string().min(1),
        bridgeNote: z.string().min(10),
      })
    )
    .default([]),
  misconceptions: z.array(MisconceptionSchema).min(2), // LAW-3.1
  reviewSeeds: z.array(ReviewPromptSeedSchema).min(2), // LAW-5.3
});

// ==================== 4. PARAMETRIC VISUAL SCENES & 4-SCOPE BLOCKS ====================

export const VisualArchetypeSchema = z.enum([
  'embedding_space_2d',
  'distributed_topology',
  'consistent_hash_ring',
  'execution_frame_trace',
  'memory_pointer_trace',
  'tree_graph_stepper',
  'crawl_index_graph',
  'serp_anatomy_lens',
  'parameter_curve',
  'attention_matrix',
]);

export const VisualSceneSchema = z.object({
  id: z.string().min(1),
  archetype: VisualArchetypeSchema,
  title: z.string().min(3),
  activeNodeCount: z.number().int().min(1).max(6), // LAW-1.3 hard ceiling
  spatialLabelsEmbedded: z.literal(true), // Mayer Spatial Contiguity
  config: z.record(z.unknown()),
});

export const PredictionOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(2),
  isCorrect: z.boolean(),
  misconceptionId: z.string().optional(),
  diagnosticFeedback: z.string().min(10),
});

export const SandboxTestCaseSchema = z.object({
  name: z.string().min(2),
  assertionCode: z.string().min(5),
});

export const LabExerciseSchema = z.object({
  id: z.string().min(1),
  scaffoldingRung: z.enum(['worked', 'faded', 'debug_repair', 'milestone', 'capstone']),
  runtime: z.enum(['javascript', 'typescript', 'python', 'sql', 'html_audit', 'architecture_sim']),
  prompt: z.string().min(15),
  starterCode: z.string().min(5),
  referenceCode: z.string().min(5),
  tests: z.array(SandboxTestCaseSchema).min(1),
  constraints: z.array(z.string()).default([]),
  idiomChecks: z.array(z.string()).default([]),
});

export const LessonBlockSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('prose'),
    id: z.string().min(1),
    text: z.string().min(10),
    citations: z.array(SourceCitationSchema).default([]),
  }),
  z.object({
    kind: z.literal('prediction_checkpoint'),
    id: z.string().min(1),
    prompt: z.string().min(10),
    options: z.array(PredictionOptionSchema).min(2).max(5),
  }),
  z.object({
    kind: z.literal('visual_scene'),
    id: z.string().min(1),
    scene: VisualSceneSchema,
  }),
  z.object({
    kind: z.literal('depth_explanation'),
    id: z.string().min(1),
    heading: z.string().min(3),
    layers: z.object({
      foundational: z.string().min(20),
      applied: z.string().min(20),
      systems: z.string().min(20),
    }),
    citations: z.array(SourceCitationSchema).default([]),
  }),
  z.object({
    kind: z.literal('lab_exercise'),
    id: z.string().min(1),
    lab: LabExerciseSchema,
  }),
  z.object({
    kind: z.literal('transfer_check'),
    id: z.string().min(1),
    prompt: z.string().min(15),
    requiredInvariants: z.array(z.string().min(3)).min(1),
  }),
]);

// ==================== 5. LESSON, COURSE & CRITIC SCORECARD ====================

export const LessonSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(4),
  coreConceptId: z.string().min(1), // LAW-1.1: exactly 1 core mental model per micro-lesson
  estimatedMinutes: z.number().int().min(4).max(20),
  blocks: z.array(LessonBlockSchema).min(3),
});

export const CourseSchema = z.object({
  schemaVersion: z.literal('1.0.0'),
  id: z.string().min(1),
  title: z.string().min(3),
  domain: DomainKindSchema,
  origin: z.enum(['flagship', 'user_ingested']),
  verifiedAtIso: z.string().datetime(),
  freshnessTtlDays: z.number().int().min(30).max(365),
  concepts: z.array(ConceptNodeSchema).min(1),
  lessons: z.array(LessonSchema).min(1),
});

export const CriticScoreSchema = z.object({
  critic: z.enum(['human_learning', 'staff_domain_sme', 'visual_craft', 'simulated_tutor']),
  score: z.number().min(0).max(10),
  blockingIssues: z.array(z.string()),
  summary: z.string().min(10),
});

export const ExhibitionScorecardSchema = z.object({
  targetId: z.string().min(1),
  evaluatedAtIso: z.string().datetime(),
  deterministicGatesPassed: z.boolean(),
  critics: z.array(CriticScoreSchema).length(4),
  approvedForExhibition: z.boolean(),
});

export type LearnerProfile = z.infer<typeof LearnerProfileSchema>;
export type ConceptMastery = z.infer<typeof ConceptMasterySchema>;
export type ConceptNode = z.infer<typeof ConceptNodeSchema>;
export type VisualScene = z.infer<typeof VisualSceneSchema>;
export type LabExercise = z.infer<typeof LabExerciseSchema>;
export type Course = z.infer<typeof CourseSchema>;
export type Lesson = z.infer<typeof LessonSchema>;
export type LessonBlock = z.infer<typeof LessonBlockSchema>;
export type ExhibitionScorecard = z.infer<typeof ExhibitionScorecardSchema>;

export * from './chapter';
