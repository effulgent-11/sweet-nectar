import { describe, it, expect } from 'vitest';
import { runJavaScriptSandboxed, runPythonSandboxed } from './node';

describe('locked-down sandbox (Node side)', () => {
  it('runs Python in Pyodide and reports test results', async () => {
    const r = await runPythonSandboxed('def add(a, b):\n    return a + b\nprint(add(2, 3))', [
      { name: 'adds', code: 'assert add(2, 3) == 5' },
      { name: 'wrong', code: 'assert add(2, 2) == 5, "2 + 2 is not 5"' },
    ]);
    expect(r.ok).toBe(true);
    expect(r.stdout).toBe('5\n');
    expect(r.tests.map((t) => t.passed)).toEqual([true, false]);
    expect(r.tests[1]!.detail).toContain('2 + 2 is not 5');
  }, 60_000);

  it('blocks the JavaScript bridge and the host filesystem', async () => {
    const js = await runPythonSandboxed('import js');
    expect(js.ok).toBe(false);
    expect(js.error).toContain('not available in the sandbox');
    const pyo = await runPythonSandboxed('import pyodide.code');
    expect(pyo.ok).toBe(false);
    const fsr = await runPythonSandboxed('open("/etc/passwd").read()');
    expect(fsr.ok).toBe(false);
    expect(fsr.error).toContain('FileNotFoundError');
  }, 60_000);

  it('kills code that never ends', async () => {
    const r = await runPythonSandboxed('while True:\n    pass', [], { timeoutMs: 6000 });
    expect(r.timedOut).toBe(true);
  }, 30_000);

  it('runs JavaScript with no process, require, fetch or eval', async () => {
    const r = await runJavaScriptSandboxed('console.log(typeof process, typeof require, typeof fetch)');
    expect(r.stdout).toBe('undefined undefined undefined\n');
    const esc = await runJavaScriptSandboxed('this.constructor.constructor("return process")()');
    expect(esc.ok).toBe(false);
    const loop = await runJavaScriptSandboxed('while (true) {}');
    expect(loop.ok).toBe(false);
  }, 30_000);
});
