// Copies the Pyodide runtime (CPython compiled to WebAssembly) from node_modules into public/pyodide,
// so learners' Python runs in their own browser from our own origin, with no CDN and no server.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const from = path.dirname(require.resolve('pyodide/package.json'));
const to = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/pyodide');
const files = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
fs.mkdirSync(to, { recursive: true });
for (const f of files) fs.copyFileSync(path.join(from, f), path.join(to, f));
console.log(`Pyodide ${require('pyodide/package.json').version} copied to public/pyodide`);
