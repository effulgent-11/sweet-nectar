import type { Chapter } from '@nectar/schema';
import { runSandboxed } from '@nectar/sandbox/node';
import { err, warn, type Finding } from './findings';

const RUNNABLE = new Set(['python', 'py', 'javascript', 'js']);
const norm = (s: string) => s.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trimEnd();

/** Runs every Python and JavaScript code block in the sandbox; compares stdout when `output` is given. */
export async function checkCodeBlocks(c: Chapter): Promise<{ findings: Finding[]; ran: number }> {
  const f: Finding[] = [];
  let ran = 0;
  for (const [si, s] of c.sections.entries()) {
    for (const [bi, b] of s.blocks.entries()) {
      if (b.type !== 'code') continue;
      const at = `sections[${si}].blocks[${bi}]`;
      if (b.run === false) continue;
      if (!RUNNABLE.has(b.lang.toLowerCase())) {
        if (b.output !== undefined) f.push(warn('CODE_NOT_RUNNABLE', at, `cannot run ${b.lang} to check its output; set "run": false or use Python or JavaScript`));
        continue;
      }
      const r = await runSandboxed(b.lang, b.code);
      if (!r) continue;
      ran++;
      if (r.timedOut) f.push(err('CODE_TIMEOUT', at, 'the example did not finish'));
      else if (!r.ok) {
        const hint = /ModuleNotFoundError|No module named/.test(r.error ?? '') ? ' (only the standard library is available; set "run": false for code that needs other packages)' : '';
        f.push(err('CODE_ERROR', at, `the example fails: ${r.error}${hint}`));
      } else if (b.output !== undefined && norm(r.stdout) !== norm(b.output)) {
        f.push(err('CODE_OUTPUT_MISMATCH', at, `printed ${JSON.stringify(norm(r.stdout).slice(0, 200))}, the chapter says ${JSON.stringify(norm(b.output).slice(0, 200))}`));
      }
    }
  }
  return { findings: f, ran };
}
