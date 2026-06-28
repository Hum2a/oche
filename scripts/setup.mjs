#!/usr/bin/env node
/**
 * First-time (or post-pull) developer setup: install deps + uncommitted env files.
 */
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function runNode(script, args = []) {
  const result = spawnSync(process.execPath, [resolve(repoRoot, script), ...args], {
    cwd: repoRoot,
    stdio: 'inherit',
  });
  if ((result.status ?? 1) !== 0) process.exit(result.status ?? 1);
}

console.log('\n  Oche setup\n');

console.log('  → npm install');
const install = spawnSync('npm', ['install'], { cwd: repoRoot, stdio: 'inherit', shell: true });
if ((install.status ?? 1) !== 0) process.exit(install.status ?? 1);

console.log('\n  → environment files');
runNode('scripts/env-setup.mjs', ['env', 'init']);
runNode('scripts/env-setup.mjs', ['env', 'merge']);
runNode('scripts/env-setup.mjs', ['dev-vars', 'init']);
runNode('scripts/env-setup.mjs', ['dev-vars', 'merge']);
runNode('scripts/env-setup.mjs', ['dev-vars', 'sync']);

console.log('\n  → doctor');
runNode('scripts/doctor.mjs');

console.log('  Next steps:');
console.log('    1. Fill DATABASE_URL in .env (Neon direct URL, not Hyperdrive)');
console.log('    2. npm run setup:dev-vars:sync   # after editing .env');
console.log('    3. npm run db:prepare');
console.log('    4. npm run dev\n');
