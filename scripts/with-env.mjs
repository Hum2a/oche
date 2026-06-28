#!/usr/bin/env node
/**
 * Run a command with DATABASE_URL taken from another env var (cross-platform).
 * Usage: node scripts/with-env.mjs DATABASE_URL_STAGING npm run db:migrate -w packages/db
 */
import { spawnSync } from 'node:child_process';
import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
config({ path: resolve(repoRoot, '.env') });

const [sourceVar, ...cmd] = process.argv.slice(2);
if (!sourceVar || cmd.length === 0) {
  console.error('Usage: node scripts/with-env.mjs <SOURCE_VAR> <command...>');
  console.error('Example: node scripts/with-env.mjs DATABASE_URL_STAGING npm run db:migrate -w packages/db');
  process.exit(1);
}

const databaseUrl = process.env[sourceVar];
if (!databaseUrl) {
  console.error(`${sourceVar} is not set — add it to .env (see .env.example).`);
  process.exit(1);
}

const result = spawnSync(cmd[0], cmd.slice(1), {
  cwd: repoRoot,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, DATABASE_URL: databaseUrl },
});

process.exit(result.status ?? 1);
