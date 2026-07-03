#!/usr/bin/env node
/**
 * Sync VERSION_SEMVER (or root package.json) across the Oche monorepo.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const rootPkgPath = join(repoRoot, 'package.json');
const version =
  process.env.VERSION_SEMVER ||
  JSON.parse(readFileSync(rootPkgPath, 'utf8')).version;

const packageJsonPaths = [
  'package.json',
  'apps/web/package.json',
  'apps/api/package.json',
  'packages/shared/package.json',
  'packages/db/package.json',
  'packages/config/package.json',
];

function bumpPackageJson(relPath) {
  const full = join(repoRoot, relPath);
  const pkg = JSON.parse(readFileSync(full, 'utf8'));
  if (pkg.version === version) return false;
  pkg.version = version;
  writeFileSync(full, `${JSON.stringify(pkg, null, 2)}\n`);
  console.log(`  ${relPath} → ${version}`);
  return true;
}

function updateOpenApiSpec() {
  const path = join(repoRoot, 'apps/api/src/openapi/spec.ts');
  const text = readFileSync(path, 'utf8');
  const next = text.replace(/version:\s*'[^']+'/, `version: '${version}'`);
  if (next === text) return false;
  writeFileSync(path, next);
  console.log(`  apps/api/src/openapi/spec.ts → ${version}`);
  return true;
}

console.log(`Syncing version pins to ${version}...`);
let changed = false;
for (const relPath of packageJsonPaths) {
  if (bumpPackageJson(relPath)) changed = true;
}
if (updateOpenApiSpec()) changed = true;
if (!changed) console.log('  (all pins already match)');
