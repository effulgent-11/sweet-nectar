import { CourseSchema, type Course } from '@nectar/schema';
import aiEngineeringMod1Raw from '../../../../courses/ai-engineering/module-01.json';
import aiEngineeringMod3Raw from '../../../../courses/ai-engineering/module-03.json';
import pythonFirstPrinciplesRaw from '../../../../courses/python-first-principles/module-01.json';

export const AI_ENGINEERING_COURSE: Course = CourseSchema.parse(aiEngineeringMod1Raw);
export const AI_ENGINEERING_MODULE_03: Course = CourseSchema.parse(aiEngineeringMod3Raw);
export const PYTHON_COURSE: Course = CourseSchema.parse(pythonFirstPrinciplesRaw);

export const LIVE_COURSES: Course[] = [
  AI_ENGINEERING_COURSE,
  AI_ENGINEERING_MODULE_03,
  PYTHON_COURSE,
];

export interface CurriculumLessonRef {
  code: string;
  title: string;
  minutes: number;
  courseId?: string;
  lessonId?: string;
  conceptId?: string;
}

export interface CurriculumModuleRef {
  num: string;
  title: string;
  why: string;
  outcome: string;
  status: 'live' | 'next';
  courseId?: string;
  lessons: CurriculumLessonRef[];
}

/**
 * Complete 10-Module / 30-Lesson Ground-Up AI Engineering Curriculum (ADR-002).
 * Verified against Chip Huyen (AI Engineering Ch. 1–10), Andrej Karpathy (Deep Dive into LLMs),
 * Anthropic (Effective Context Engineering + Building Effective Agents & MCP),
 * Hamel Husain & Shreya Shankar (AI Evals), and 2026 Multimodal + AI Security standards.
 */
export const AI_ENGINEERING_CURRICULUM_10: CurriculumModuleRef[] = [
  {
    num: '01',
    title: 'The Big Picture & How LLMs Actually Work',
    why: 'See the complete 5-layer AI application before studying any sub-component, then feel next-token prediction, BPE tokenization, training stages, and context attention firsthand.',
    outcome: 'Explain every moving piece from user input to verified answer and implement temperature-scaled softmax, BPE token budgeting, and context window packing.',
    status: 'live',
    courseId: AI_ENGINEERING_COURSE.id,
    lessons: [
      {
        code: '1.1',
        title: 'What Actually Happens When You Talk to an AI?',
        minutes: 10,
        courseId: AI_ENGINEERING_COURSE.id,
        lessonId: 'l1-ai-system-and-prediction',
        conceptId: 'ai-system-next-token-prediction',
      },
      {
        code: '1.2',
        title: 'Tokens, Subwords & Why Models Miscount Letters',
        minutes: 9,
        courseId: AI_ENGINEERING_COURSE.id,
        lessonId: 'l2-tokens-and-subwords',
        conceptId: 'subword-tokenization-budget',
      },
      {
        code: '1.3',
        title: 'How Models Are Born: Pre-Training, Post-Training & Context Attention',
        minutes: 11,
        courseId: AI_ENGINEERING_COURSE.id,
        lessonId: 'l3-training-and-attention-window',
        conceptId: 'model-training-and-attention-window',
      },
    ],
  },
  {
    num: '02',
    title: 'Prompt & Context Engineering + Structured Outputs',
    why: 'Once you see the context window as finite working memory, designing unambiguous instructions, few-shot anchors, and schema-enforced JSON outputs is the highest-leverage engineering skill.',
    outcome: 'Engineer versioned system prompts, strict JSON/tool-schema decoding, and context compaction budgets that hold under adversarial inputs.',
    status: 'next',
    lessons: [
      { code: '2.1', title: 'Context as Finite RAM: System, State & Grounding Order', minutes: 10 },
      { code: '2.2', title: 'Constrained Decoding & Guaranteed JSON Schemas', minutes: 11 },
      { code: '2.3', title: 'Defensive Prompting, Few-Shot Selection & Context Pruning', minutes: 12 },
    ],
  },
  {
    num: '03',
    title: 'Memory & Retrieval — Embeddings, Search & RAG',
    why: 'Raw LLMs know nothing about your private policies or live documentation. Retrieval supplies grounded evidence before generation begins.',
    outcome: 'Diagnose semantic chunking breaks, combine BM25 and dense vectors via Reciprocal Rank Fusion, and measure ranking quality with Recall@k and MRR.',
    status: 'live',
    courseId: AI_ENGINEERING_MODULE_03.id,
    lessons: [
      {
        code: '3.1',
        title: 'Why High Cosine Similarity Still Returns the Wrong Answer',
        minutes: 10,
        courseId: AI_ENGINEERING_MODULE_03.id,
        lessonId: 'l1-semantic-geometry',
        conceptId: 'cosine-boundary-integrity',
      },
      {
        code: '3.2',
        title: 'Why Vector Search Alone Fails Exact Identifiers (Hybrid BM25 + RRF)',
        minutes: 11,
        courseId: AI_ENGINEERING_MODULE_03.id,
        lessonId: 'l2-hybrid-rrf',
        conceptId: 'hybrid-retrieval-rrf',
      },
      {
        code: '3.3',
        title: 'Measuring What Actually Changed: Recall@k, MRR & Retrieval Evals',
        minutes: 12,
        courseId: AI_ENGINEERING_MODULE_03.id,
        lessonId: 'l3-retrieval-evals',
        conceptId: 'retrieval-eval-harness',
      },
    ],
  },
  {
    num: '04',
    title: 'Evaluation Engineering (Evals) & Error Analysis',
    why: 'Probabilistic systems fail silently. Without systematic trace review, failure taxonomies, and calibrated judges, every prompt edit is guesswork.',
    outcome: 'Build golden datasets, code-based and LLM-as-a-Judge assertions, human-calibrated TPR/TNR alignment, and CI regression gates.',
    status: 'next',
    lessons: [
      { code: '4.1', title: 'Look at Your Data: Open Coding Traces & Failure Taxonomies', minutes: 10 },
      { code: '4.2', title: 'Code Assertions vs. Calibrated LLM-as-a-Judge Rubrics', minutes: 12 },
      { code: '4.3', title: 'CI Regression Gates, Synthetic Edge Cases & Slice Metrics', minutes: 11 },
    ],
  },
  {
    num: '05',
    title: 'Workflows, Tool Use, Function Calling & MCP',
    why: 'Models cannot query live order tables or trigger actions alone. Clean tool contracts and predictable workflows outperform runaway autonomous loops.',
    outcome: 'Design deterministic tool schemas, connect Model Context Protocol (MCP) servers, and choose the right workflow pattern (routing, chaining, evaluator-optimizer).',
    status: 'next',
    lessons: [
      { code: '5.1', title: 'Function Calling Contracts, Idempotency & Error Recovery', minutes: 10 },
      { code: '5.2', title: 'Composable Workflows vs. Open Loops (Anthropic Patterns)', minutes: 11 },
      { code: '5.3', title: 'Model Context Protocol (MCP): Tools, Resources & Permissions', minutes: 12 },
    ],
  },
  {
    num: '06',
    title: 'Autonomous Agents, Memory & Sandboxed Execution',
    why: 'Multi-step coding and research tasks need planning loops, episodic/procedural memory, isolated sandboxes, and hard termination budgets.',
    outcome: 'Architect bounded agent loops with checkpointed state, sub-agent isolation, and safe tool-execution sandboxes.',
    status: 'next',
    lessons: [
      { code: '6.1', title: 'Planning, Verification & Stopping Conditions in Agent Loops', minutes: 12 },
      { code: '6.2', title: 'Working, Episodic & Semantic Memory Architectures', minutes: 11 },
      { code: '6.3', title: 'Multi-Agent Handoffs, Sandboxes & Human-in-the-Loop Gates', minutes: 12 },
    ],
  },
  {
    num: '07',
    title: 'Multimodal AI: Vision, Audio, Video & Document Parsing',
    why: 'Real business data lives in PDFs with dense tables, screenshots, and voice calls—not clean UTF-8 markdown.',
    outcome: 'Engineer layout-aware PDF/image pipelines, multimodal embeddings, and low-latency streaming voice turn-taking.',
    status: 'next',
    lessons: [
      { code: '7.1', title: 'How Vision & Audio Tokens Enter the Transformer', minutes: 10 },
      { code: '7.2', title: 'Layout-Aware Document, Chart & Table Extraction Pipelines', minutes: 11 },
      { code: '7.3', title: 'Real-Time Streaming Voice & Interruptible Turn-Taking', minutes: 12 },
    ],
  },
  {
    num: '08',
    title: 'Fine-Tuning, Distillation & Post-Training (LoRA / DPO / GRPO)',
    why: 'Know exactly when prompting and RAG hit their ceiling—and how to distill frontier reasoning into fast, narrow specialist models.',
    outcome: 'Curate high-signal SFT/preference datasets, configure LoRA/QLoRA adapters, and evaluate distilled specialist models rigorously.',
    status: 'next',
    lessons: [
      { code: '8.1', title: 'Decision Matrix: Prompting vs. RAG vs. Fine-Tuning', minutes: 10 },
      { code: '8.2', title: 'Data Curation, Synthetic Distillation & LoRA Mechanics', minutes: 12 },
      { code: '8.3', title: 'Preference Tuning (DPO) & Verifiable Reward Loops (GRPO)', minutes: 12 },
    ],
  },
  {
    num: '09',
    title: 'Inference Optimization, Latency, Caching & FinOps',
    why: 'A brilliant prototype collapses in production if Time-to-First-Token takes 6 seconds or token spend explodes 20× at scale.',
    outcome: 'Optimize TTFT vs. TPOT, KV-cache prefix hits, semantic caching, quantization, model routing, and cost-per-task budgets.',
    status: 'next',
    lessons: [
      { code: '9.1', title: 'Prefill vs. Decode Physics: TTFT, TPOT & KV Cache', minutes: 11 },
      { code: '9.2', title: 'Prompt Prefix Caching, Batching & Quantization Trade-Offs', minutes: 11 },
      { code: '9.3', title: 'Cascaded Model Routing & Production Cost Budgets', minutes: 10 },
    ],
  },
  {
    num: '10',
    title: 'AI Security, Guardrails, Observability & Production Ops',
    why: 'Indirect prompt injection, tool data exfiltration, PII leaks, and silent model drift turn demos into real security incidents.',
    outcome: 'Harden AI applications with privilege boundaries, input/output guardrails, red-team eval suites, and live trace observability.',
    status: 'next',
    lessons: [
      { code: '10.1', title: 'Direct & Indirect Prompt Injection + Data Exfiltration Defense', minutes: 11 },
      { code: '10.2', title: 'Layered Input/Output Guardrails, PII Scrubbing & Least Privilege', minutes: 11 },
      { code: '10.3', title: 'Production Telemetry, Drift Alerts & Continuous Feedback Loops', minutes: 12 },
    ],
  },
];

export interface UpcomingTrack {
  id: string;
  title: string;
  domain: string;
  summary: string;
  firstModule: string;
  modulesMeta: string;
}

export const UPCOMING_TRACKS: UpcomingTrack[] = [
  {
    id: 'system-design-track',
    title: 'System Design',
    domain: 'Distributed Systems',
    summary: 'Constraint-driven architecture, consistent hashing, queues, failover physics, and Staff-level trade-off defense.',
    firstModule: 'Module 01: Back-of-the-Envelope Budgets & Tail Latency',
    modulesMeta: '8 modules · Coming next',
  },
  {
    id: 'dsa-track',
    title: 'Data Structures & Algorithms',
    domain: 'Problem Solving',
    summary: 'Invariant discovery, synchronized pointer & tree state tracers, pattern recognition, and adversarial edge-case repair.',
    firstModule: 'Module 01: Sliding Window & Two-Pointer Invariants',
    modulesMeta: '9 modules · Coming next',
  },
];

export function isAiEngineeringCourse(courseId: string): boolean {
  return courseId.startsWith('ai-engineering-');
}

export function getCourseById(courseId: string): Course | undefined {
  return LIVE_COURSES.find((c) => c.id === courseId);
}

export function getLessonByIds(courseId: string, lessonId: string) {
  const course = getCourseById(courseId);
  if (!course) return undefined;
  const lessonIndex = course.lessons.findIndex((l) => l.id === lessonId);
  if (lessonIndex === -1) return undefined;
  const lesson = course.lessons[lessonIndex]!;
  const concept = course.concepts.find((c) => c.id === lesson.coreConceptId) ?? course.concepts[0]!;
  const prevLesson = lessonIndex > 0 ? course.lessons[lessonIndex - 1] : undefined;
  const nextLesson = lessonIndex < course.lessons.length - 1 ? course.lessons[lessonIndex + 1] : undefined;
  return { course, lesson, concept, lessonIndex, prevLesson, nextLesson };
}
