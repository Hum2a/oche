#!/usr/bin/env node
/**
 * Generate Oche API keys (x-oche-owner) and optional secrets.
 *
 *   npm run keys:generate              # one key → .oche-keys.json + sync .dev.vars
 *   npm run keys:generate -- --count 3
 *   npm run keys:generate -- --secret  # MEDIA_SIGNING_SECRET only
 *   npm run keys:show
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const keysPath = resolve(repoRoot, '.oche-keys.json');
const devVarsPath = resolve(repoRoot, 'apps/api/.dev.vars');

/** @param {string[]} argv */
function parseArgs(argv) {
  const opts = { count: 1, secret: false, show: false, print: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--count') opts.count = Math.max(1, Number(argv[++i]) || 1);
    else if (a === '--secret') opts.secret = true;
    else if (a === '--show') opts.show = true;
    else if (a === '--print') opts.print = true;
    else if (a === '--help' || a === '-h') opts.help = true;
  }
  return opts;
}

function usage() {
  console.log(`Usage:
  npm run keys:generate              Generate 1 API key + owner UUID
  npm run keys:generate -- --count 3 Generate multiple keys
  npm run keys:generate -- --secret  Generate MEDIA_SIGNING_SECRET
  npm run keys:show                  List keys in .oche-keys.json

Keys are stored in .oche-keys.json (gitignored) and synced to apps/api/.dev.vars
as OCHE_API_KEYS for local wrangler dev. Built-in demo-key-a/b still work.`);
}

/** @returns {Record<string, string>} */
function readKeysFile() {
  if (!existsSync(keysPath)) return {};
  try {
    const parsed = JSON.parse(readFileSync(keysPath, 'utf8'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch {
    console.warn('  Warning: .oche-keys.json invalid - starting fresh.');
  }
  return {};
}

/** @param {Record<string, string>} map */
function writeKeysFile(map) {
  writeFileSync(keysPath, `${JSON.stringify(map, null, 2)}\n`, 'utf8');
}

/** @param {Record<string, string>} map */
function syncDevVars(map) {
  const json = JSON.stringify(map);
  /** @type {string[]} */
  let lines = [];
  if (existsSync(devVarsPath)) {
    lines = readFileSync(devVarsPath, 'utf8').split('\n');
  }

  let found = false;
  const out = lines.map((line) => {
    if (line.startsWith('OCHE_API_KEYS=')) {
      found = true;
      return `OCHE_API_KEYS=${quoteDevVar(json)}`;
    }
    return line;
  });

  if (!found) {
    if (out.length && out[out.length - 1] !== '') out.push('');
    out.push('# API keys map (api-key -> owner uuid). Regenerate: npm run keys:generate');
    out.push(`OCHE_API_KEYS=${quoteDevVar(json)}`);
  }

  writeFileSync(devVarsPath, `${out.join('\n').trimEnd()}\n`, 'utf8');
}

/** @param {string} value */
function quoteDevVar(value) {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function generateApiKey() {
  return `oche_${randomBytes(12).toString('hex')}`;
}

function generateSigningSecret() {
  return randomBytes(32).toString('hex');
}

/** @param {string} key @param {string} ownerId */
function printKeyUsage(key, ownerId) {
  console.log(`  Key:      ${key}`);
  console.log(`  Owner ID: ${ownerId}`);
  console.log(`  Header:   x-oche-owner: ${key}`);
  console.log(`  curl:     curl -H "x-oche-owner: ${key}" http://localhost:8787/sessions`);
  console.log(`  WS:       ws://localhost:8787/sessions/<id>/live?key=${key}`);
}

function showKeys() {
  const map = readKeysFile();
  const entries = Object.entries(map);
  console.log('\n  Oche API keys (.oche-keys.json)\n');
  if (entries.length === 0) {
    console.log('  (none - run npm run keys:generate)\n');
    console.log('  Built-in demo keys still work: demo-key-a, demo-key-b\n');
    return;
  }
  for (const [key, ownerId] of entries) {
    printKeyUsage(key, ownerId);
    console.log('');
  }
}

/** @param {ReturnType<typeof parseArgs>} opts */
function generateKeys(opts) {
  const map = readKeysFile();
  /** @type {Array<[string, string]>} */
  const created = [];

  for (let i = 0; i < opts.count; i++) {
    let key = generateApiKey();
    while (map[key]) key = generateApiKey();
    const ownerId = randomUUID();
    map[key] = ownerId;
    created.push([key, ownerId]);
  }

  if (!opts.print) {
    writeKeysFile(map);
    syncDevVars(map);
  }

  console.log('\n  Generated API key(s)\n');
  for (const [key, ownerId] of created) {
    printKeyUsage(key, ownerId);
    console.log('');
  }

  if (!opts.print) {
    console.log('  Saved → .oche-keys.json');
    console.log('  Synced → apps/api/.dev.vars (OCHE_API_KEYS)');
    console.log('  Restart npm run dev:api if it is already running.\n');
  }
}

function generateSecret() {
  const secret = generateSigningSecret();
  console.log('\n  MEDIA_SIGNING_SECRET (64 hex chars)\n');
  console.log(`  ${secret}\n`);
  console.log('  Add to root .env, then:');
  console.log('    npm run setup:dev-vars:sync');
  console.log('  For staging/prod:');
  console.log('    npx wrangler secret put MEDIA_SIGNING_SECRET --env staging');
  console.log('    npx wrangler secret put MEDIA_SIGNING_SECRET --env production\n');
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  usage();
  process.exit(0);
}
if (opts.show) showKeys();
else if (opts.secret) generateSecret();
else generateKeys(opts);
