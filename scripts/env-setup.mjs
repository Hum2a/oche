#!/usr/bin/env node
/**
 * Initialise or merge uncommitted env files from their *.example templates.
 *
 *   node scripts/env-setup.mjs env init|merge
 *   node scripts/env-setup.mjs dev-vars init|merge|sync
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const TARGETS = {
  env: {
    label: '.env',
    dest: resolve(repoRoot, '.env'),
    example: resolve(repoRoot, '.env.example'),
  },
  'dev-vars': {
    label: 'apps/api/.dev.vars',
    dest: resolve(repoRoot, 'apps/api/.dev.vars'),
    example: resolve(repoRoot, 'apps/api/.dev.vars.example'),
    syncFromEnv: ['DATABASE_URL', 'MEDIA_SIGNING_SECRET', 'OCHE_JWT_SECRET'],
  },
};

/** @param {string} content */
function parseEnvKeys(content) {
  /** @type {Set<string>} */
  const keys = new Set();
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const m = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=/);
    if (m) keys.add(m[1]);
  }
  return keys;
}

/**
 * Append keys present in example but missing from dest.
 * @param {string} exampleContent
 * @param {string} destContent
 */
function mergeEnvContent(exampleContent, destContent) {
  const destKeys = parseEnvKeys(destContent);
  /** @type {string[]} */
  const additions = [];
  /** @type {string[]} */
  const pendingComments = [];

  for (const line of exampleContent.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#') || trimmed === '') {
      pendingComments.push(line);
      continue;
    }

    const m = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!m) {
      pendingComments.push(line);
      continue;
    }

    const [, key] = m;
    if (destKeys.has(key)) {
      pendingComments.length = 0;
      continue;
    }

    if (additions.length === 0 && pendingComments.length > 0) {
      additions.push(...pendingComments);
    }
    additions.push(line);
    destKeys.add(key);
    pendingComments.length = 0;
  }

  if (additions.length === 0) return { content: destContent, added: 0 };

  const header = '\n# --- Added from example (npm run setup:env:merge) ---\n';
  return {
    content: `${destContent.trimEnd()}${header}${additions.join('\n')}\n`,
    added: additions.filter((l) => /^[A-Za-z_]/.test(l.trim())).length,
  };
}

/** @param {string} content @param {Record<string, string | undefined>} values */
function applyEnvValues(content, values) {
  const lines = content.split('\n');
  const seen = new Set();

  const updated = lines.map((line) => {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!m) return line;
    const [, key] = m;
    const next = values[key];
    if (next === undefined || next === '') return line;
    seen.add(key);
    return `${key}=${quoteEnvValue(next)}`;
  });

  for (const [key, value] of Object.entries(values)) {
    if (value && !seen.has(key)) updated.push(`${key}=${quoteEnvValue(value)}`);
  }

  return `${updated.join('\n').trimEnd()}\n`;
}

/** @param {string} value */
function quoteEnvValue(value) {
  if (/[\s#"']/.test(value)) return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  return value;
}

/** @param {keyof typeof TARGETS} target @param {'init' | 'merge' | 'sync'} action */
function run(target, action) {
  const spec = TARGETS[target];
  if (!spec) {
    console.error(`Unknown target "${target}". Use: env | dev-vars`);
    process.exit(1);
  }

  if (!existsSync(spec.example)) {
    console.error(`Missing template: ${spec.example}`);
    process.exit(1);
  }

  const exampleContent = readFileSync(spec.example, 'utf8');

  if (action === 'init') {
    if (existsSync(spec.dest)) {
      console.log(`  ${spec.label} already exists — skipped init (use merge to add new keys).`);
      return;
    }
    copyFileSync(spec.example, spec.dest);
    console.log(`  Created ${spec.label} from example.`);
    return;
  }

  if (action === 'merge') {
    if (!existsSync(spec.dest)) {
      copyFileSync(spec.example, spec.dest);
      console.log(`  Created ${spec.label} from example.`);
      return;
    }
    const destContent = readFileSync(spec.dest, 'utf8');
    const { content, added } = mergeEnvContent(exampleContent, destContent);
    if (added === 0) {
      console.log(`  ${spec.label} is up to date — no new keys from example.`);
      return;
    }
    writeFileSync(spec.dest, content, 'utf8');
    console.log(`  Merged ${added} new key(s) into ${spec.label}.`);
    return;
  }

  if (action === 'sync') {
    if (target !== 'dev-vars') {
      console.error('sync is only supported for dev-vars.');
      process.exit(1);
    }
    config({ path: resolve(repoRoot, '.env') });
    if (!existsSync(spec.dest)) {
      copyFileSync(spec.example, spec.dest);
      console.log(`  Created ${spec.label} from example.`);
    }
    const destContent = readFileSync(spec.dest, 'utf8');
    /** @type {Record<string, string | undefined>} */
    const values = {};
    for (const key of spec.syncFromEnv ?? []) values[key] = process.env[key];
    writeFileSync(spec.dest, applyEnvValues(destContent, values), 'utf8');
    const synced = Object.entries(values)
      .filter(([, v]) => v)
      .map(([k]) => k);
    console.log(
      synced.length
        ? `  Synced ${synced.join(', ')} from .env → ${spec.label}.`
        : `  ${spec.label} unchanged — set values in .env first.`,
    );
  }
}

const [target, action] = process.argv.slice(2);
if (!target || !action) {
  console.error('Usage: node scripts/env-setup.mjs <env|dev-vars> <init|merge|sync>');
  process.exit(1);
}

run(target, action);
