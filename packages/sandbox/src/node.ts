/**
 * Server-side and CI code execution for verifying chapters. Node only: import from
 * `@nectar/sandbox/node`, never from browser code.
 *
 * Python runs in Pyodide (WebAssembly) inside a separate Node process locked down with the
 * Node permission model. JavaScript runs in a separate Node process with the same lock and
 * a `vm` context that has no `require`, `process` or network globals. Both are killed at a
 * wall-clock limit. Nothing here ever runs code on the host's own Python.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export interface SandboxTest {
  name: string;
  code: string;
}

export interface SandboxResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
  tests: { name: string; passed: boolean; detail: string }[];
  durationMs: number;
  timedOut?: boolean;
}

export interface SandboxOptions {
  timeoutMs?: number;
  memoryMb?: number;
}

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

function pyodideDir(): string {
  return path.dirname(require.resolve('pyodide/package.json'));
}

function runLocked(
  script: string,
  args: string[],
  readable: string[],
  job: unknown,
  { timeoutMs = 20_000, memoryMb = 256 }: SandboxOptions
): Promise<SandboxResult> {
  const started = Date.now();
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [
        '--permission',
        ...readable.map((r) => `--allow-fs-read=${r}`),
        `--max-old-space-size=${memoryMb}`,
        '--disallow-code-generation-from-strings',
        script,
        ...args,
      ],
      { env: {}, stdio: ['pipe', 'pipe', 'pipe'] }
    );
    let out = '';
    let err = '';
    let killed = false;
    const timer = setTimeout(() => {
      killed = true;
      child.kill('SIGKILL');
    }, timeoutMs);
    child.stdout.on('data', (d) => {
      if (out.length < 512 * 1024) out += d;
    });
    child.stderr.on('data', (d) => {
      if (err.length < 64 * 1024) err += d;
    });
    child.on('close', () => {
      clearTimeout(timer);
      const durationMs = Date.now() - started;
      if (killed) {
        resolve({ ok: false, stdout: '', stderr: err, error: `Timed out after ${timeoutMs} ms`, tests: [], durationMs, timedOut: true });
        return;
      }
      const line = out.trim().split('\n').pop() ?? '';
      try {
        resolve({ ...(JSON.parse(line) as SandboxResult), durationMs });
      } catch {
        resolve({ ok: false, stdout: out, stderr: err, error: err.trim().split('\n').pop() || 'Sandbox crashed', tests: [], durationMs });
      }
    });
    child.stdin.end(JSON.stringify(job));
  });
}

/** Runs Python in Pyodide in a locked-down process. Optional tests run in the same namespace after the code. */
export function runPythonSandboxed(code: string, tests: SandboxTest[] = [], opts: SandboxOptions = {}): Promise<SandboxResult> {
  const dir = pyodideDir();
  const script = path.join(here, 'python-runner.mjs');
  // Pyodide's first load compiles ~10 MB of WebAssembly, so allow more time than a JS run.
  return runLocked(script, [dir + path.sep], [dir, script], { code, tests }, { timeoutMs: 30_000, memoryMb: 512, ...opts });
}

/** Runs JavaScript in a fresh `vm` context inside a locked-down process. */
export function runJavaScriptSandboxed(code: string, tests: SandboxTest[] = [], opts: SandboxOptions = {}): Promise<SandboxResult> {
  const script = path.join(here, 'js-runner.mjs');
  return runLocked(script, [], [script], { code, tests }, { timeoutMs: 5_000, memoryMb: 128, ...opts });
}

export function runSandboxed(lang: string, code: string, tests: SandboxTest[] = [], opts: SandboxOptions = {}) {
  const l = lang.toLowerCase();
  if (l === 'python' || l === 'py') return runPythonSandboxed(code, tests, opts);
  if (l === 'javascript' || l === 'js') return runJavaScriptSandboxed(code, tests, opts);
  return null;
}
