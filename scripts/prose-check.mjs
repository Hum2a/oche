#!/usr/bin/env node
/**
 * Fail CI if the em dash (U+2014) appears in tracked source/docs.
 * Run with --fix to apply the same replacements as a one-off cleanup.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const EM = '\u2014';
const fix = process.argv.includes('--fix');

const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  'coverage',
  '.wrangler',
  'playwright-report',
  'test-results',
]);

const SKIP_FILES = new Set(['scripts/prose-check.mjs', 'scripts/strip-em-dashes.mjs']);

const EXT = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.json',
  '.css',
  '.html',
  '.md',
  '.mdc',
  '.yml',
  '.yaml',
  '.mjs',
  '.sh',
  '.sql',
  '.toml',
]);

const ROOT_NAMES = new Set([
  '.gitignore',
  '.cursorignore',
  '.cursorindexingignore',
  'CODEOWNERS',
]);

function walk(dir, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const rel = join(dir, ent.name).replace(/\\/g, '/');
    const short = rel.replace(process.cwd().replace(/\\/g, '/') + '/', '');
    if (SKIP_FILES.has(short)) continue;

    if (ent.isDirectory()) {
      walk(join(dir, ent.name), out);
      continue;
    }

    const ext = extname(ent.name);
    if (EXT.has(ext) || ROOT_NAMES.has(ent.name)) out.push(join(dir, ent.name));
  }
  return out;
}

function replace(content) {
  return content
    .replace(new RegExp(`'${EM}'`, 'g'), "'-'")
    .replace(new RegExp(`"${EM}"`, 'g'), '"-"')
    .replace(new RegExp(` ${EM} `, 'g'), ' - ')
    .replaceAll(EM, '-');
}

const root = process.cwd();
const hits = [];

for (const file of walk(root)) {
  const raw = readFileSync(file, 'utf8');
  if (!raw.includes(EM)) continue;

  if (fix) {
    writeFileSync(file, replace(raw), 'utf8');
    console.log('fixed:', file.replace(root + (process.platform === 'win32' ? '\\' : '/'), ''));
    continue;
  }

  const lines = raw.split('\n');
  lines.forEach((line, i) => {
    if (line.includes(EM)) {
      hits.push({ file, line: i + 1, text: line.trim().slice(0, 120) });
    }
  });
}

if (fix) {
  console.log('prose:check --fix complete');
  process.exit(0);
}

if (hits.length) {
  console.error(`Found ${hits.length} em dash (U+2014) occurrence(s):`);
  for (const h of hits.slice(0, 20)) {
    const rel = h.file.replace(root + (process.platform === 'win32' ? '\\' : '/'), '');
    console.error(`  ${rel}:${h.line}  ${h.text}`);
  }
  if (hits.length > 20) console.error(`  ... and ${hits.length - 20} more`);
  console.error('\nRun `node scripts/prose-check.mjs --fix` or rewrite with . , : or ASCII hyphen.');
  process.exit(1);
}

console.log('prose:check OK');
