#!/usr/bin/env node
/** DNS CNAMEs + Pages custom domains in one step. */
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2] ?? 'all';

function run(script) {
  const r = spawnSync(process.execPath, [resolve(repoRoot, script), target], {
    cwd: repoRoot,
    stdio: 'inherit',
  });
  if (r.status) process.exit(r.status ?? 1);
}

console.log('\n→ deploy domains (DNS + Pages)\n');
run('scripts/dns-setup.mjs');
run('scripts/pages-domains.mjs');
console.log('Next: npm run verify:urls\n');
