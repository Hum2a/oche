#!/usr/bin/env node
/**
 * Run npm scripts in sequence (cross-platform - no shell && needed).
 * Usage: node scripts/run-steps.mjs db:migrate db:force-rls db:seed
 */
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const steps = process.argv.slice(2);

if (steps.length === 0) {
  console.error('Usage: node scripts/run-steps.mjs <npm-script> [...]');
  process.exit(1);
}

for (const step of steps) {
  console.log(`\n→ npm run ${step}\n`);
  const result = spawnSync('npm', ['run', step], { cwd: repoRoot, stdio: 'inherit', shell: true });
  if ((result.status ?? 1) !== 0) process.exit(result.status ?? 1);
}
