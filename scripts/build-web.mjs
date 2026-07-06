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
  local: {
    api: process.env.VITE_API_BASE,
    app: process.env.APP_ORIGIN ?? 'http://localhost:5173',
  },
  staging: {
    api: process.env.VITE_API_BASE_STAGING ?? process.env.VITE_API_BASE,
    app: process.env.APP_ORIGIN_STAGING ?? 'https://oche-staging.humza-butt.space',
  },
  production: {
    api: process.env.VITE_API_BASE_PROD ?? process.env.VITE_API_BASE,
    app: process.env.APP_ORIGIN_PROD ?? 'https://oche.humza-butt.space',
  },
};

const picked = byTarget[target] ?? byTarget.local;
const apiBase = picked.api ?? 'http://localhost:8787';
const appOrigin = picked.app;

console.log(`\n→ build:web (${target}) with VITE_API_BASE=${apiBase}, VITE_APP_ORIGIN=${appOrigin}\n`);

const result = spawnSync('npm', ['run', 'build', '-w', 'apps/web'], {
  cwd: repoRoot,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, VITE_API_BASE: apiBase, VITE_APP_ORIGIN: appOrigin },
});

process.exit(result.status ?? 1);
