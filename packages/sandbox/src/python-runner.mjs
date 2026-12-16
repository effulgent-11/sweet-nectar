// Runs untrusted Python inside Pyodide (CPython compiled to WebAssembly).
//
// Launched only by runPythonSandboxed() in node.ts, as its own Node process with:
//   --permission           no file writes, no child processes, no worker threads, no native addons
//   --allow-fs-read=<pyodide dir and this file only>
//   --max-old-space-size   a memory ceiling
//   an empty environment, and a wall-clock kill from the parent.
// Inside, the JavaScript bridge modules are removed before user code runs, and the
// JavaScript globals that reach the network are deleted, so Python cannot reach the
// host through Pyodide's FFI.
//
// Protocol: one JSON job on stdin -> one JSON result line on stdout.
//   job:    { code: string, tests?: {name, code}[], stdin?: string }
//   result: { ok, stdout, stderr, error?, tests: {name, passed, detail}[], durationMs }

import { pathToFileURL } from 'node:url';

const out = process.stdout;
const started = performance.now();

const readStdin = async () => {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString('utf8');
};

const job = JSON.parse(await readStdin());
const indexURL = process.argv[2];
// Pyodide's NODEFS reads fs flag constants through process.binding, which --permission forbids.
// Hand it the same constants from the public API; the host filesystem is never mounted.
{
  const { constants } = await import('node:fs');
  const osMod = await import('node:os');
  process.binding = (name) => {
    if (name === 'constants') return { fs: constants, os: osMod.constants };
    throw new Error('process.binding is not available in the sandbox');
  };
}
const { loadPyodide } = await import(pathToFileURL(indexURL + 'pyodide.mjs').href);

let stdout = '';
let stderr = '';
const MAX_OUT = 64 * 1024;
const py = await loadPyodide({
  indexURL,
  stdout: (s) => {
    if (stdout.length < MAX_OUT) stdout += s + '\n';
  },
  stderr: (s) => {
    if (stderr.length < MAX_OUT) stderr += s + '\n';
  },
  stdin: () => null,
  env: { HOME: '/home/pyodide' },
});

// Cut the network-capable globals off before any user code runs.
for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'Request', 'Response', 'Headers']) {
  try {
    delete globalThis[name];
  } catch {}
}

const LOCKDOWN = `
import sys, importlib.abc

_BLOCKED = ("js", "pyodide_js", "pyodide", "_pyodide", "pyodide_http", "micropip", "_pyodide_core")

class _Block(importlib.abc.MetaPathFinder):
    def find_spec(self, name, path=None, target=None):
        if name.split(".")[0] in _BLOCKED:
            raise ImportError(f"module {name!r} is not available in the sandbox")
        return None

for _m in list(sys.modules):
    if _m.split(".")[0] in _BLOCKED:
        del sys.modules[_m]
sys.meta_path.insert(0, _Block())
del _Block, _m, importlib
`;

const result = { ok: true, stdout: '', stderr: '', tests: [], durationMs: 0 };

const errorLine = (e) => {
  const msg = String(e && e.message ? e.message : e);
  const lines = msg.trim().split('\n');
  return lines[lines.length - 1] || msg;
};

try {
  py.runPython(LOCKDOWN);
  const ns = py.globals.get('dict')();
  try {
    py.runPython(job.code, { globals: ns, filename: '<chapter>' });
  } catch (e) {
    result.ok = false;
    result.error = errorLine(e);
  }
  for (const t of job.tests ?? []) {
    if (!result.ok) {
      result.tests.push({ name: t.name, passed: false, detail: `Code error: ${result.error}` });
      continue;
    }
    try {
      py.runPython(t.code, { globals: ns, filename: `<test:${t.name}>` });
      result.tests.push({ name: t.name, passed: true, detail: 'Passed.' });
    } catch (e) {
      const line = errorLine(e);
      result.tests.push({ name: t.name, passed: false, detail: line === 'AssertionError' ? 'Assertion failed.' : line });
    }
  }
} catch (e) {
  result.ok = false;
  result.error = errorLine(e);
}

result.stdout = stdout;
result.stderr = stderr;
result.durationMs = Math.round(performance.now() - started);
out.write(JSON.stringify(result) + '\n');
process.exit(0);
