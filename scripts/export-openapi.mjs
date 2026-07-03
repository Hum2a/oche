#!/usr/bin/env node
/**
 * Export OpenAPI spec from the API source of truth → apps/web/public/openapi.json
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(repoRoot, 'apps/web/public');
const outFile = resolve(outDir, 'openapi.json');

const inline = `
import { openApiDocument } from './apps/api/src/openapi/spec.ts';
process.stdout.write(JSON.stringify(openApiDocument, null, 2));
`;

const result = spawnSync('npx', ['tsx', '-e', inline], {
  cwd: repoRoot,
  encoding: 'utf8',
  shell: true,
});

if (result.status !== 0) {
  console.error(result.stderr || result.stdout);
  process.exit(result.status ?? 1);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outFile, result.stdout.trim() + '\n', 'utf8');
console.log(`→ wrote ${outFile}`);
