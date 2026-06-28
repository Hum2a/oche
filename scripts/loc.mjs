#!/usr/bin/env node
/** Lines-of-code report by extension, plus a tests-vs-source ratio. Zero deps. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const IGNORE = new Set(['node_modules', 'dist', '.git', 'coverage', 'playwright-report', '.wrangler']);
const counts = {};
let testLines = 0;
let srcLines = 0;

function walk(dir) {
  for (const e of readdirSync(dir)) {
    if (IGNORE.has(e)) continue;
    const p = join(dir, e);
    const s = statSync(p);
    if (s.isDirectory()) walk(p);
    else {
      const ext = extname(e) || '(none)';
      if (!['.ts', '.tsx', '.mjs', '.css', '.md', '.json', '.sql', '.toml'].includes(ext)) continue;
      const lines = readFileSync(p, 'utf8').split('\n').length;
      counts[ext] = (counts[ext] ?? 0) + lines;
      if (/\.(test|spec)\.|tests\//.test(p)) testLines += lines;
      else if (['.ts', '.tsx', '.mjs'].includes(ext)) srcLines += lines;
    }
  }
}
walk('.');

const total = Object.values(counts).reduce((a, b) => a + b, 0);
console.log('\n  Lines of code by type');
console.log('  ' + '─'.repeat(28));
for (const [ext, n] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
  console.log('  ' + ext.padEnd(8) + String(n).padStart(8));
}
console.log('  ' + '─'.repeat(28));
console.log('  ' + 'total'.padEnd(8) + String(total).padStart(8));
console.log(
  `\n  tests:src (code) = ${testLines}:${srcLines} (${srcLines ? (testLines / srcLines).toFixed(2) : 0}x)\n`,
);
