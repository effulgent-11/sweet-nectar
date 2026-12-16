import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { CourseSchema, type Course, type LessonBlock } from '@nectar/schema';

export interface GateViolation {
  code: string;
  severity: 'error' | 'warning';
  location: string;
  message: string;
}

export interface GateReport {
  courseId: string;
  passed: boolean;
  violations: GateViolation[];
  checksExecuted: string[];
}

export const BANNED_CLICHES: RegExp[] = [
  /in today'?s (fast-paced|rapidly evolving) (world|landscape|era)/i,
  /\blet'?s dive (right )?in\b/i,
  /\bunlock the power of\b/i,
  /\bplays a crucial role\b/i,
  /\bgame[- ]changer\b/i,
  /\bit is important to note that\b/i,
  /\bfeels magical\b/i,
  /\bproduction shock\b/i,
  /\btwo shocks\b/i,
  /\bchat toys\b/i,
  /\bbirth stages\b/i,
  /\bappear before your eyes\b/i,
  /\bmake that math yours\b/i,
  /\bspot on\./i,
  /\bexactly right\./i,
];

const MAX_PROSE_WORDS = 150;

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Topological cycle check for Knowledge Graph prerequisite DAG */
function detectCycle(course: Course): string[] | null {
  const idSet = new Set(course.concepts.map((c) => c.id));
  const adj = new Map<string, string[]>();
  for (const c of course.concepts) {
    adj.set(
      c.id,
      c.prerequisites.filter((p) => idSet.has(p))
    );
  }

  const state = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
  const stack: string[] = [];

  function dfs(node: string): string[] | null {
    state.set(node, 1);
    stack.push(node);
    for (const next of adj.get(node) ?? []) {
      if (state.get(next) === 1) {
        return [...stack.slice(stack.indexOf(next)), next];
      }
      if (!state.get(next)) {
        const cyc = dfs(next);
        if (cyc) return cyc;
      }
    }
    stack.pop();
    state.set(node, 2);
    return null;
  }

  for (const c of course.concepts) {
    if (!state.get(c.id)) {
      const cyc = dfs(c.id);
      if (cyc) return cyc;
    }
  }
  return null;
}

/** Deterministic execution check for JS, TS, Python, SQL, and declarative audit sandbox labs */
function runCodeAssertions(
  runtime: 'javascript' | 'typescript' | 'python' | 'sql' | 'html_audit' | 'architecture_sim',
  code: string,
  assertions: { name: string; assertionCode: string }[]
): { passed: boolean; error?: string } {
  if (runtime === 'javascript' || runtime === 'typescript') {
    try {
      const script = `${code}\n${assertions.map((a) => `(() => { ${a.assertionCode} })();`).join('\n')}`;
      vm.runInNewContext(script, {}, { timeout: 1500 });
      return { passed: true };
    } catch (err) {
      return { passed: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  if (runtime === 'python') {
    try {
      const pyScript = `${code}\n${assertions.map((a) => a.assertionCode).join('\n')}\n`;
      execFileSync('python3', ['-c', pyScript], { timeout: 3000, stdio: 'pipe' });
      return { passed: true };
    } catch (err) {
      return { passed: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  if (runtime === 'sql') {
    try {
      const pySqlHarness = [
        'import sqlite3',
        'conn = sqlite3.connect(":memory:")',
        `sql_code = ${JSON.stringify(code)}`,
        'cur = conn.cursor()',
        ...assertions.map((a) => a.assertionCode),
      ].join('\n');
      execFileSync('python3', ['-c', pySqlHarness], { timeout: 3000, stdio: 'pipe' });
      return { passed: true };
    } catch (err) {
      return { passed: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  // html_audit / architecture_sim run declarative assertion scripts in JS context over `artifact`
  try {
    const script = `const artifact = ${JSON.stringify(code)};\n${assertions
      .map((a) => `(() => { ${a.assertionCode} })();`)
      .join('\n')}`;
    vm.runInNewContext(script, {}, { timeout: 1500 });
    return { passed: true };
  } catch (err) {
    return { passed: false, error: err instanceof Error ? err.message : String(err) };
  }
}

function checkTextForSlop(text: string, location: string, violations: GateViolation[]) {
  for (const pattern of BANNED_CLICHES) {
    const m = text.match(pattern);
    if (m) {
      violations.push({
        code: 'EDITORIAL_BANNED_CLICHE',
        severity: 'error',
        location,
        message: `Banned AI filler cliché detected: "${m[0]}"`,
      });
    }
  }
}

export function lintCourse(rawInput: unknown): GateReport {
  const violations: GateViolation[] = [];
  const checksExecuted: string[] = ['zod_schema_validation'];

  const parsed = CourseSchema.safeParse(rawInput);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      violations.push({
        code: 'SCHEMA_INVALID',
        severity: 'error',
        location: issue.path.join('.') || 'root',
        message: issue.message,
      });
    }
    return {
      courseId:
        typeof rawInput === 'object' && rawInput !== null && 'id' in rawInput
          ? String((rawInput as { id: unknown }).id)
          : 'unknown',
      passed: false,
      violations,
      checksExecuted,
    };
  }

  const course = parsed.data;
  const conceptIds = new Set(course.concepts.map((c) => c.id));

  // 1. Knowledge Graph DAG integrity
  checksExecuted.push('knowledge_graph_dag_check');
  for (const concept of course.concepts) {
    for (const prereq of concept.prerequisites) {
      if (!conceptIds.has(prereq)) {
        violations.push({
          code: 'DAG_MISSING_PREREQUISITE',
          severity: 'error',
          location: `concepts.${concept.id}`,
          message: `References unknown prerequisite concept "${prereq}".`,
        });
      }
    }
  }
  const cycle = detectCycle(course);
  if (cycle) {
    violations.push({
      code: 'DAG_CYCLE_DETECTED',
      severity: 'error',
      location: 'concepts',
      message: `Circular prerequisite cycle detected: ${cycle.join(' -> ')}`,
    });
  }

  // 2. Lesson-level Layer 0 Cognitive & Editorial Gates
  checksExecuted.push('layer0_cognitive_budgets', 'editorial_anti_slop', 'ask_before_show', 'lab_execution_proof');

  for (const lesson of course.lessons) {
    if (!conceptIds.has(lesson.coreConceptId)) {
      violations.push({
        code: 'LESSON_ORPHAN_CONCEPT',
        severity: 'error',
        location: `lessons.${lesson.id}`,
        message: `coreConceptId "${lesson.coreConceptId}" does not exist in course.concepts.`,
      });
    }

    checkTextForSlop(lesson.title, `lessons.${lesson.id}.title`, violations);

    let firstPredictionIdx = -1;
    let firstFormalDepthIdx = -1;
    let hasVisual = false;
    let hasTransfer = false;

    lesson.blocks.forEach((block: LessonBlock, idx: number) => {
      const loc = `lessons.${lesson.id}.blocks[${idx}](${block.id})`;

      if (block.kind === 'prose') {
        const wc = wordCount(block.text);
        if (wc > MAX_PROSE_WORDS) {
          violations.push({
            code: 'LAW_1_2_PROSE_CEILING',
            severity: 'error',
            location: loc,
            message: `Uninterrupted prose block has ${wc} words (hard ceiling: ${MAX_PROSE_WORDS}).`,
          });
        }
        checkTextForSlop(block.text, loc, violations);
        if (course.origin === 'user_ingested' && block.citations.length === 0) {
          violations.push({
            code: 'EPISTEMIC_MISSING_CITATION',
            severity: 'error',
            location: loc,
            message: 'User-ingested course prose must attach at least one verifiable source citation.',
          });
        }
      }

      if (block.kind === 'prediction_checkpoint') {
        if (firstPredictionIdx === -1) firstPredictionIdx = idx;
        if (!block.options.some((o) => o.isCorrect)) {
          violations.push({
            code: 'PREDICTION_NO_CORRECT_OPTION',
            severity: 'error',
            location: loc,
            message: 'Prediction checkpoint must have at least one correct option.',
          });
        }
        checkTextForSlop(block.prompt, `${loc}.prompt`, violations);
        for (const opt of block.options) {
          checkTextForSlop(opt.diagnosticFeedback, `${loc}.options.${opt.id}.diagnosticFeedback`, violations);
        }
      }

      if (block.kind === 'visual_scene') {
        hasVisual = true;
        checkTextForSlop(block.scene.title, `${loc}.scene.title`, violations);
      }

      if (block.kind === 'depth_explanation') {
        if (firstFormalDepthIdx === -1) firstFormalDepthIdx = idx;
        checkTextForSlop(block.heading, `${loc}.heading`, violations);
        for (const [tier, txt] of Object.entries(block.layers)) {
          const wc = wordCount(txt);
          if (wc > MAX_PROSE_WORDS) {
            violations.push({
              code: 'LAW_1_2_PROSE_CEILING',
              severity: 'error',
              location: `${loc}.${tier}`,
              message: `Depth tier "${tier}" has ${wc} words (hard ceiling: ${MAX_PROSE_WORDS}).`,
            });
          }
          checkTextForSlop(txt, `${loc}.${tier}`, violations);
        }
      }

      if (block.kind === 'lab_exercise') {
        const refRes = runCodeAssertions(block.lab.runtime, block.lab.referenceCode, block.lab.tests);
        if (!refRes.passed) {
          violations.push({
            code: 'LAB_REFERENCE_FAILED',
            severity: 'error',
            location: loc,
            message: `Reference solution failed deterministic tests: ${refRes.error}`,
          });
        }
        if (block.lab.scaffoldingRung !== 'worked') {
          const starterRes = runCodeAssertions(block.lab.runtime, block.lab.starterCode, block.lab.tests);
          if (starterRes.passed) {
            violations.push({
              code: 'LAB_STARTER_ALREADY_PASSES',
              severity: 'error',
              location: loc,
              message: `Starter code for "${block.lab.scaffoldingRung}" lab already passes all tests before learner intervention.`,
            });
          }
        }
      }

      if (block.kind === 'transfer_check') {
        hasTransfer = true;
        checkTextForSlop(block.prompt, `${loc}.prompt`, violations);
      }
    });

    // LAW-3.2 Ask Before Show
    if (firstPredictionIdx === -1) {
      violations.push({
        code: 'LAW_3_2_MISSING_ASK_BEFORE_SHOW',
        severity: 'error',
        location: `lessons.${lesson.id}`,
        message: 'Lesson must include a prediction_checkpoint (Ask Before Show).',
      });
    } else if (firstFormalDepthIdx !== -1 && firstPredictionIdx > firstFormalDepthIdx) {
      violations.push({
        code: 'LAW_3_2_ASK_AFTER_SHOW',
        severity: 'error',
        location: `lessons.${lesson.id}`,
        message: 'Prediction checkpoint must appear BEFORE the formal depth_explanation block.',
      });
    }

    if (!hasVisual) {
      violations.push({
        code: 'MISSING_VISUAL_REPRESENTATION',
        severity: 'error',
        location: `lessons.${lesson.id}`,
        message: 'Lesson must include at least one parametric visual_scene.',
      });
    }

    // LAW-5.1 Mandatory Transfer Check
    if (!hasTransfer) {
      violations.push({
        code: 'LAW_5_1_MISSING_TRANSFER_CHECK',
        severity: 'error',
        location: `lessons.${lesson.id}`,
        message: 'Lesson must close with a transfer_check block.',
      });
    }
  }

  return {
    courseId: course.id,
    passed: violations.filter((v) => v.severity === 'error').length === 0,
    violations,
    checksExecuted,
  };
}

export * from './blind-eval-rubric.js';

