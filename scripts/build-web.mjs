#!/usr/bin/env node
/**
 * Build the SPA with the correct VITE_API_BASE for each environment.
 * Usage: node scripts/build-web.mjs [local|staging|production]
 */
import { spawnSync } from 'node:child_process';
import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
config({ path: resolve(repoRoot, '.env') });

const target = process.argv[2] ?? 'local';

const byTarget = {
  local: process.env.VITE_API_BASE,
  staging: process.env.VITE_API_BASE_STAGING ?? process.env.VITE_API_BASE,
  production: process.env.VITE_API_BASE_PROD ?? process.env.VITE_API_BASE,
};

const apiBase = byTarget[target] ?? 'http://localhost:8787';

console.log(`\n→ build:web (${target}) with VITE_API_BASE=${apiBase}\n`);

const result = spawnSync('npm', ['run', 'build', '-w', 'apps/web'], {
  cwd: repoRoot,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, VITE_API_BASE: apiBase },
});

process.exit(result.status ?? 1);
