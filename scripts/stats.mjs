#!/usr/bin/env node
/** Quick repo stats: file count, test count, last commit. */
import { execSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const IGNORE = new Set(['node_modules', 'dist', '.git', 'coverage']);
let files = 0,
  tests = 0;
(function walk(d) {
  for (const e of readdirSync(d)) {
    if (IGNORE.has(e)) continue;
    const p = join(d, e);
    if (statSync(p).isDirectory()) {
      walk(p);
    } else {
      files++;
      if (/\.(test|spec)\./.test(e)) tests++;
    }
  }
})('.');
let commit = 'n/a';
try {
  commit = execSync('git log -1 --pretty=%h\\ %s', { stdio: ['ignore', 'pipe', 'ignore'] })
    .toString()
    .trim();
} catch {
  /* not a git repo */
}
console.log(`\n  Oche stats\n  files: ${files}\n  test files: ${tests}\n  last commit: ${commit}\n`);
