// Runs a learner's Python in Pyodide inside this Web Worker, off the page's thread.
// Protocol: { id, code, tests: [{name, assertionCode}] } -> { id, ok, stdout, error, tests: [{name, passed, detail}], durationMs }
import { loadPyodide } from '/pyodide/pyodide.mjs';

let out = '';
const ready = loadPyodide({
  indexURL: '/pyodide/',
  stdout: (s) => { if (out.length < 65536) out += s + '\n'; },
  stderr: (s) => { if (out.length < 65536) out += s + '\n'; },
});

const lastLine = (e) => {
  const lines = String(e && e.message ? e.message : e).trim().split('\n');
  return lines[lines.length - 1];
};

self.onmessage = async ({ data }) => {
  const py = await ready;
  const started = performance.now();
  out = '';
  const result = { id: data.id, ok: true, stdout: '', tests: [], durationMs: 0 };
  const ns = py.globals.get('dict')();
  try {
    py.runPython(data.code, { globals: ns, filename: '<learner>' });
  } catch (e) {
    result.ok = false;
    result.error = lastLine(e);
  }
  for (const t of data.tests || []) {
    if (!result.ok) {
      result.tests.push({ name: t.name, passed: false, detail: `Code error: ${result.error}` });
      continue;
    }
    try {
      py.runPython(t.assertionCode, { globals: ns, filename: `<test:${t.name}>` });
      result.tests.push({ name: t.name, passed: true, detail: 'Passed deterministic assertion.' });
    } catch (e) {
      const line = lastLine(e);
      result.tests.push({ name: t.name, passed: false, detail: line === 'AssertionError' ? 'Assertion failed.' : line.replace(/^AssertionError: /, '') });
    }
  }
  ns.destroy();
  result.stdout = out;
  result.durationMs = Math.round(performance.now() - started);
  self.postMessage(result);
};
