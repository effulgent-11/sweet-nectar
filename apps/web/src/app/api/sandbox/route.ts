import { NextResponse } from 'next/server';
import { execFileSync } from 'node:child_process';
import { LabExerciseSchema } from '@nectar/schema';
import { evaluateIdiomChecks, type SandboxRunResult, type SandboxTestOutcome } from '@nectar/sandbox';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { lab?: unknown; code?: unknown };
    const parsedLab = LabExerciseSchema.safeParse(body.lab);
    if (!parsedLab.success || typeof body.code !== 'string') {
      return NextResponse.json({ error: 'Invalid lab payload or source code.' }, { status: 400 });
    }

    const lab = parsedLab.data;
    const code = body.code;
    const started = performance.now();
    const idiomFeedback = evaluateIdiomChecks(code, lab.idiomChecks ?? []);

    if (lab.runtime !== 'python') {
      return NextResponse.json(
        { error: `Server route only handles python runtime; run ${lab.runtime} locally in browser.` },
        { status: 400 }
      );
    }

    // Build an isolated Python runner emitting structured JSON test outcomes
    const pyHarness = `
import json, io, contextlib, traceback

user_code = ${JSON.stringify(code)}
tests = ${JSON.stringify(lab.tests)}

ns = {}
buf = io.StringIO()
results = []

try:
    with contextlib.redirect_stdout(buf):
        exec(compile(user_code, "<learner>", "exec"), ns)
except Exception as exc:
    tb = traceback.format_exception_only(type(exc), exc)[-1].strip()
    for t in tests:
        results.append({"name": t["name"], "passed": False, "detail": f"Code error: {tb}"})
    print(json.dumps({"results": results, "stdout": buf.getvalue()}))
    raise SystemExit(0)

for t in tests:
    try:
        with contextlib.redirect_stdout(buf):
            exec(compile(t["assertionCode"], f"<test:{t['name']}>", "exec"), ns)
        results.append({"name": t["name"], "passed": True, "detail": "Passed deterministic assertion."})
    except AssertionError as exc:
        msg = str(exc).strip() or "Assertion failed."
        results.append({"name": t["name"], "passed": False, "detail": msg})
    except Exception as exc:
        tb = traceback.format_exception_only(type(exc), exc)[-1].strip()
        results.append({"name": t["name"], "passed": False, "detail": tb})

print(json.dumps({"results": results, "stdout": buf.getvalue()}))
`;

    const rawOut = execFileSync('python3', ['-I', '-c', pyHarness], {
      timeout: 2500,
      encoding: 'utf-8',
      maxBuffer: 256 * 1024,
    });

    const parsedOut = JSON.parse(rawOut.trim()) as {
      results: SandboxTestOutcome[];
      stdout: string;
    };

    const result: SandboxRunResult = {
      passed: parsedOut.results.every((r) => r.passed),
      runtime: 'python',
      engine: 'local-python',
      durationMs: Math.max(1, Math.round(performance.now() - started)),
      tests: parsedOut.results,
      idiomFeedback,
      stdout: parsedOut.stdout,
    };

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Execution timed out or failed.';
    return NextResponse.json(
      {
        passed: false,
        runtime: 'python',
        engine: 'local-python',
        durationMs: 0,
        tests: [{ name: 'execution', passed: false, detail: message }],
        idiomFeedback: [],
        stdout: '',
        error: message,
      } satisfies SandboxRunResult,
      { status: 200 }
    );
  }
}
