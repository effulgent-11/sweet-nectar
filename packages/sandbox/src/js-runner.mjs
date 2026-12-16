// Runs untrusted JavaScript in a fresh vm context. Launched only by runJavaScriptSandboxed()
// in node.ts, as its own Node process under --permission with an empty environment.
// The context gets `console` and nothing else: no require, process, fetch or timers.
import vm from 'node:vm';

const chunks = [];
for await (const c of process.stdin) chunks.push(c);
const job = JSON.parse(Buffer.concat(chunks).toString('utf8'));
const started = performance.now();

let stdout = '';
const fmt = (a) => (typeof a === 'string' ? a : (() => { try { return JSON.stringify(a); } catch { return String(a); } })());
const consoleShim = Object.freeze({
  log: (...a) => { if (stdout.length < 65536) stdout += a.map(fmt).join(' ') + '\n'; },
  error: (...a) => { if (stdout.length < 65536) stdout += a.map(fmt).join(' ') + '\n'; },
});
const ctx = vm.createContext({ console: consoleShim }, { codeGeneration: { strings: false, wasm: false } });
const result = { ok: true, stdout: '', stderr: '', tests: [], durationMs: 0 };
const msg = (e) => (e && e.message ? e.message : String(e));

try {
  vm.runInContext(job.code, ctx, { timeout: 2000, filename: 'chapter.js' });
} catch (e) {
  result.ok = false;
  result.error = msg(e);
}
for (const t of job.tests ?? []) {
  if (!result.ok) {
    result.tests.push({ name: t.name, passed: false, detail: `Code error: ${result.error}` });
    continue;
  }
  try {
    vm.runInContext(t.code, ctx, { timeout: 2000, filename: `test-${t.name}.js` });
    result.tests.push({ name: t.name, passed: true, detail: 'Passed.' });
  } catch (e) {
    result.tests.push({ name: t.name, passed: false, detail: msg(e) });
  }
}
result.stdout = stdout;
result.durationMs = Math.round(performance.now() - started);
process.stdout.write(JSON.stringify(result) + '\n');
process.exit(0);
