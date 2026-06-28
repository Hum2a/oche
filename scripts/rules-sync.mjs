#!/usr/bin/env node
/**
 * Mirror .cursor/rules -> .claude/rules + .agents/rules so .cursor is the single source of truth.
 * `--check` exits non-zero if mirrors are stale (for CI / `rules:check`).
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = '.cursor/rules';
const TARGETS = ['.claude/rules', '.agents/rules'];
const check = process.argv.includes('--check');

const files = readdirSync(SRC).filter((f) => f.endsWith('.mdc'));
let stale = false;

for (const target of TARGETS) {
  if (!check) mkdirSync(target, { recursive: true });
  for (const f of files) {
    const src = readFileSync(join(SRC, f), 'utf8');
    const dest = join(target, f);
    if (check) {
      if (!existsSync(dest) || readFileSync(dest, 'utf8') !== src) {
        stale = true;
        console.error(`stale: ${dest}`);
      }
    } else {
      writeFileSync(dest, src);
    }
  }
}

if (check && stale) {
  console.error('Rule mirrors are out of date. Run `npm run rules:sync`.');
  process.exit(1);
}
console.log(check ? 'rules:check OK' : `Synced ${files.length} rules to ${TARGETS.join(', ')}`);
