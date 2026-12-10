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

// Do not set shell:true. The -e program is multiline, and /bin/sh would
// parse `import` as a command (this is what broke Cloudflare Pages builds).
const result = spawnSync('npx', ['tsx', '-e', inline], {
  cwd: repoRoot,
  encoding: 'utf8',
});

if (result.status !== 0) {
  console.error(result.stderr || result.stdout);
  process.exit(result.status ?? 1);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outFile, result.stdout.trim() + '\n', 'utf8');

// JSON.stringify does not match Prettier (short arrays stay expanded).
// Format in place so `export:openapi` and `format:check` agree.
const pretty = spawnSync(
  process.execPath,
  [resolve(repoRoot, 'node_modules/prettier/bin/prettier.cjs'), '--write', outFile],
  { cwd: repoRoot, encoding: 'utf8' },
);
if (pretty.status !== 0) {
  console.error(pretty.stderr || pretty.stdout);
  process.exit(pretty.status ?? 1);
}

console.log(`→ wrote ${outFile}`);
