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
 * Complete 10-Module Ground-Up AI Engineering Curriculum (ADR-002).
 * Incorporates Module 01's 5-lesson Cognitive Load Theory (CLT) expansion (45m, 1 mental model per micro-lesson)
 * and Module 03's 2026 RAG expansion (two-stage cross-encoder reranking, contextual retrieval, and ACL-filtered/agentic search).
 * Verified against Chip Huyen (AI Engineering Ch. 1–10), Andrej Karpathy (Deep Dive into LLMs),
 * Anthropic (Effective Context Engineering + Building Effective Agents & MCP),
 * Hamel Husain & Shreya Shankar (AI Evals), and 2026 Multimodal + AI Security standards.
 */
export const AI_ENGINEERING_CURRICULUM_10: CurriculumModuleRef[] = [
  {
    num: '01',
    title: 'Foundations of Language Models',
    why: 'Build a ground-up mental model of how language models work: next-token prediction, subword tokens, probability and temperature, causal self-attention inside bounded context windows, and how training phases plus a deterministic harness turn a raw predictor into reliable software.',
    outcome: 'Implement BPE pair merging, numerically stable softmax sampling, orphan-safe contiguous context packing, and a deterministic flight-support harness while diagnosing fluency illusions, token inflation, and context rot.',
    status: 'live',
    courseId: AI_ENGINEERING_COURSE.id,
    lessons: AI_ENGINEERING_COURSE.lessons.map((l, idx) => ({
      code: `1.${idx + 1}`,
      title: l.title,
      minutes: l.estimatedMinutes,
      courseId: AI_ENGINEERING_COURSE.id,
      lessonId: l.id,
      conceptId: l.coreConceptId,
    })),
  },
  {
    num: '02',
    title: 'Prompt & Context Engineering + Structured Outputs',
    why: 'Once you see the context window as finite working memory, designing unambiguous instructions, few-shot anchors, and schema-enforced JSON outputs is the highest-leverage engineering skill.',
    outcome: 'Engineer versioned system prompts with clean instruction hierarchy, constrained JSON/tool-schema decoding, few-shot selection, context compaction, and delimiter hygiene.',
    status: 'next',
    lessons: [
      { code: '2.1', title: 'Instruction Hierarchy, Context Placement & Prompt Versioning', minutes: 10 },
      { code: '2.2', title: 'Constrained Decoding & Guaranteed JSON Schemas', minutes: 11 },
      { code: '2.3', title: 'Few-Shot Selection, Context Compaction & Delimiter Hygiene', minutes: 12 },
    ],
  },
  {
    num: '03',
    title: 'Memory & Retrieval — Embeddings, Search & RAG',
    why: 'Raw LLMs know nothing about your private policies or post-cutoff documentation. Retrieval supplies grounded, permission-checked evidence before generation begins.',
    outcome: 'Diagnose semantic chunking breaks, fuse BM25 and dense vectors via Reciprocal Rank Fusion, measure Recall@k and MRR, and architect retrieve-then-rerank, contextual, and permission-safe (ACL-filtered) RAG pipelines.',
    status: 'live',
    courseId: AI_ENGINEERING_MODULE_03.id,
    lessons: [
      ...AI_ENGINEERING_MODULE_03.lessons.map((l, idx) => ({
        code: `3.${idx + 1}`,
        title: l.title,
        minutes: l.estimatedMinutes,
        courseId: AI_ENGINEERING_MODULE_03.id,
        lessonId: l.id,
        conceptId: l.coreConceptId,
      })),
      {
        code: '3.4',
        title: 'Two-Stage Cross-Encoder Reranking & Contextual Retrieval',
        minutes: 11,
      },
      {
        code: '3.5',
        title: 'Metadata/ACL Pre-Filtering & Agentic Search vs. Static RAG',
        minutes: 11,
      },
    ],
  },
  {
    num: '04',
    title: 'Evaluation Engineering (Evals) & Error Analysis',
    why: 'Probabilistic systems fail silently. Without systematic trace review, failure taxonomies, and calibrated judges, every prompt edit is guesswork.',
    outcome: 'Open-code traces into failure taxonomies, build code-based and human-calibrated LLM-as-a-Judge assertions (TPR/TNR), evaluate agent/RAG trajectories and faithfulness (pass@k), and enforce CI regression gates.',
    status: 'next',
    lessons: [
      { code: '4.1', title: 'Look at Your Data: Open Coding Traces & Failure Taxonomies', minutes: 10 },
      { code: '4.2', title: 'Code Assertions vs. Calibrated LLM-as-a-Judge Rubrics', minutes: 12 },
      { code: '4.3', title: 'Agent & RAG Trajectory/Faithfulness Evals (pass@k), CI Gates & Slice Metrics', minutes: 11 },
    ],
  },
  {
    num: '05',
    title: 'Workflows, Tool Use, Function Calling & MCP',
    why: 'Models cannot query live order tables or trigger actions alone. Clean tool contracts and predictable workflows outperform runaway autonomous loops.',
    outcome: 'Design deterministic, idempotent tool schemas, pick composable workflow patterns over open loops, and harden Model Context Protocol (MCP) servers against tool-context bloat, OAuth over-scoping, and tool poisoning.',
    status: 'next',
    lessons: [
      { code: '5.1', title: 'Function Calling Contracts, Idempotency & Error Recovery', minutes: 10 },
      { code: '5.2', title: 'Composable Workflows vs. Open Loops (Anthropic Patterns)', minutes: 11 },
      { code: '5.3', title: 'Model Context Protocol (MCP): Tool-Context Bloat, OAuth & Tool-Poisoning Security', minutes: 12 },
    ],
  },
  {
    num: '06',
    title: 'Autonomous Agents, Memory & Sandboxed Execution',
    why: 'Multi-step coding and research tasks need planning loops, episodic/procedural memory, isolated sandboxes, and hard termination budgets.',
    outcome: 'Architect bounded agent loops with verification and stopping conditions, working/episodic/semantic memory, sub-agent handoffs, isolated sandboxes, and human-in-the-loop gates.',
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
    why: 'Real business data lives in PDFs with dense tables, screenshots, video clips, and voice calls—not clean UTF-8 markdown.',
    outcome: 'Trace how vision, audio, and video tokens enter Transformers, build layout-aware PDF/chart/table extraction pipelines, and engineer low-latency interruptible streaming voice turn-taking.',
    status: 'next',
    lessons: [
      { code: '7.1', title: 'How Vision, Audio & Video Tokens Enter the Transformer', minutes: 10 },
      { code: '7.2', title: 'Layout-Aware Document, Chart & Table Extraction Pipelines', minutes: 11 },
      { code: '7.3', title: 'Real-Time Streaming Voice & Interruptible Turn-Taking', minutes: 12 },
    ],
  },
  {
    num: '08',
    title: 'Fine-Tuning, Distillation & Post-Training (LoRA / DPO / GRPO)',
    why: 'Know exactly when prompting and RAG hit their ceiling—and how to distill frontier reasoning into fast, narrow specialist models.',
    outcome: 'Choose cleanly between prompting, RAG, and fine-tuning, curate distilled datasets, size VRAM budgets for LoRA/QLoRA adapters, and apply preference tuning (DPO) and verifiable-reward RL (GRPO).',
    status: 'next',
    lessons: [
      { code: '8.1', title: 'Decision Matrix: Prompting vs. RAG vs. Fine-Tuning', minutes: 10 },
      { code: '8.2', title: 'Data Curation, Synthetic Distillation, LoRA / QLoRA & VRAM Budgeting', minutes: 12 },
      { code: '8.3', title: 'Preference Tuning (DPO) & Verifiable Reward Loops (GRPO)', minutes: 12 },
    ],
  },
  {
    num: '09',
    title: 'Inference Optimization, Latency, Caching & FinOps',
    why: 'A brilliant prototype collapses in production if Time-to-First-Token takes 6 seconds or token spend explodes 20× at scale.',
    outcome: 'Optimize prefill/decode physics (TTFT, TPOT, KV cache), prefix and semantic caching, continuous batching (PagedAttention), speculative decoding, quantization, and cascaded model routing cost budgets.',
    status: 'next',
    lessons: [
      { code: '9.1', title: 'Prefill vs. Decode Physics: TTFT, TPOT & KV Cache', minutes: 11 },
      { code: '9.2', title: 'Prefix & Semantic Caching, Continuous Batching (PagedAttention) & Speculative Decoding', minutes: 11 },
      { code: '9.3', title: 'Quantization, Cascaded Model Routing & Production Cost Budgets', minutes: 10 },
    ],
  },
  {
    num: '10',
    title: 'AI Security, Guardrails, Observability & Production Ops',
    why: 'Indirect prompt injection, tool data exfiltration, PII leaks, and silent provider drift turn demos into real security incidents.',
    outcome: 'Defend against direct/indirect prompt injection and data exfiltration with least-privilege guardrails, PII scrubbing, red-team eval suites, silent provider drift alerts, and shadow rollbacks.',
    status: 'next',
    lessons: [
      { code: '10.1', title: 'Direct & Indirect Prompt Injection + Data Exfiltration Defense', minutes: 11 },
      { code: '10.2', title: 'Layered Input/Output Guardrails, PII Scrubbing & Least Privilege', minutes: 11 },
      { code: '10.3', title: 'Red-Team Eval Suites, Silent Provider Drift & Shadow Rollbacks', minutes: 12 },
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
