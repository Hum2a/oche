#!/usr/bin/env node
/** Environment doctor: Node version, required env vars, wrangler presence. */
import './load-env.mjs';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const rows = [];
const want = readFileSync('.nvmrc', 'utf8').trim();
const have = process.versions.node.split('.')[0];
rows.push(['Node major', have, have === want ? 'ok' : `want ${want}`]);

for (const v of ['DATABASE_URL'])
  rows.push(['env ' + v, process.env[v] ? 'set' : 'missing', process.env[v] ? 'ok' : 'set in .env']);

try {
  execSync('npx wrangler --version', { stdio: 'ignore' });
  rows.push(['wrangler', 'present', 'ok']);
} catch {
  rows.push(['wrangler', 'missing', 'npm i']);
}

rows.push([
  '.env',
  existsSync('.env') ? 'present' : 'missing',
  existsSync('.env') ? 'ok' : 'npm run setup:env',
]);

rows.push([
  'apps/api/.dev.vars',
  existsSync('apps/api/.dev.vars') ? 'present' : 'missing',
  existsSync('apps/api/.dev.vars') ? 'ok' : 'npm run setup:dev-vars',
]);

const wranglerToml = existsSync('apps/api/wrangler.toml')
  ? readFileSync('apps/api/wrangler.toml', 'utf8')
  : '';
const hyperdrivePlaceholder = /<HYPERDRIVE_ID_/.test(wranglerToml);
rows.push([
  'hyperdrive ids',
  hyperdrivePlaceholder ? 'placeholder' : 'set',
  hyperdrivePlaceholder ? 'replace <HYPERDRIVE_ID_*> in apps/api/wrangler.toml' : 'ok',
]);

console.log('\n  Oche doctor');
for (const [k, v, note] of rows) console.log('  ' + k.padEnd(14) + String(v).padEnd(12) + note);
console.log('');
