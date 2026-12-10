import fs from 'node:fs';
import path from 'node:path';
import { lintCourse } from './index';

const targetDirs = process.argv.slice(2);
const dirsToScan = targetDirs.length > 0 ? targetDirs : ['fixtures'];

function collectJsonFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsonFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.json') && !entry.name.startsWith('bad-')) {
      results.push(full);
    }
  }
  return results.sort();
}

const files: string[] = [];
for (const dir of dirsToScan) {
  const resolved = path.resolve(process.cwd(), dir);
  if (!fs.existsSync(resolved)) {
    console.error(`Directory not found: ${resolved}`);
    process.exit(1);
  }
  files.push(...collectJsonFiles(resolved));
}

let failedCount = 0;

for (const fullPath of files) {
  const label = path.relative(process.cwd(), fullPath);
  const raw = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
  const report = lintCourse(raw);
  if (report.passed) {
    console.log(`PASS  ${label} (${report.checksExecuted.length} gates verified)`);
  } else {
    failedCount++;
    console.error(`FAIL  ${label}`);
    for (const v of report.violations) {
      console.error(`      [${v.code}] ${v.location}: ${v.message}`);
    }
  }
}

if (failedCount > 0) {
  console.error(`\nQuality Gate failed: ${failedCount}/${files.length} courses rejected.`);
  process.exit(1);
}

console.log(`\nAll ${files.length} courses passed deterministic quality gates.`);
