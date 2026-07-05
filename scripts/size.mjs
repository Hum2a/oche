#!/usr/bin/env node
/** Report built bundle sizes (gzip est.) vs a budget. Non-zero exit if over. */
import { gzipSync } from 'node:zlib';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BUDGET_KB = 220; // SPA JS budget
const dir = 'apps/web/dist/assets';
if (!existsSync(dir)) {
  console.log('No build found - run `npm run build` first.');
  process.exit(0);
}

let raw = 0,
  gz = 0;
for (const f of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
  const buf = readFileSync(join(dir, f));
  raw += statSync(join(dir, f)).size;
  gz += gzipSync(buf).length;
}
const gzKb = (gz / 1024).toFixed(1);
console.log(`  SPA JS: ${(raw / 1024).toFixed(1)} KB raw · ${gzKb} KB gzip (budget ${BUDGET_KB} KB)`);
if (gz / 1024 > BUDGET_KB) {
  console.error('  OVER BUDGET');
  process.exit(1);
}
console.log('  within budget ✓');
