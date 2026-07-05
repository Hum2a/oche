#!/usr/bin/env node
/**
 * Start wrangler dev with DATABASE_URL from the repo-root .env (Windows-friendly).
 */
import { spawn } from 'node:child_process';
import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
config({ path: resolve(repoRoot, '.env') });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL missing - copy .env.example to .env and fill Neon URL.');
  process.exit(1);
}

const apiDir = resolve(repoRoot, 'apps/api');
const args = ['wrangler', 'dev', '--var', `DATABASE_URL:${databaseUrl}`];
if (process.env.MEDIA_SIGNING_SECRET) {
  args.push('--var', `MEDIA_SIGNING_SECRET:${process.env.MEDIA_SIGNING_SECRET}`);
}
if (process.env.OCHE_JWT_SECRET) {
  args.push('--var', `OCHE_JWT_SECRET:${process.env.OCHE_JWT_SECRET}`);
} else {
  args.push('--var', 'OCHE_JWT_SECRET:dev-jwt-secret-change-in-prod');
}

const child = spawn('npx', args, {
  cwd: apiDir,
  stdio: 'inherit',
  shell: true,
  env: process.env,
});

child.on('exit', (code) => process.exit(code ?? 0));
