#!/usr/bin/env node
/**
 * Sync secrets and variables from local .env + apps/api/.dev.vars to Cloudflare.
 *
 *   npm run cf:sync              # staging + production
 *   npm run cf:sync:staging
 *   npm run cf:sync:prod
 *   npm run cf:sync -- --dry-run # print plan only
 *
 * Requires in .env:
 *   CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN
 *   MEDIA_SIGNING_SECRET, OCHE_JWT_SECRET (and VITE_* for Pages)
 *
 * Worker plain vars (APP_ORIGIN, ENVIRONMENT) live in apps/api/wrangler.toml.
 * DATABASE_URL is never uploaded (Hyperdrive in cloud; local .dev.vars only).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { PAGES_TARGETS, SYNC_BLOCKLIST, WORKER_TARGETS } from './cf-sync.config.mjs';
import { cfAccount, requireCfEnv } from './cloudflare-api.mjs';
import { pick, readEnvFile } from './parse-env-file.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
config({ path: resolve(repoRoot, '.env') });

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const targetArg = args.find((a) => a !== '--dry-run') ?? 'all';

const targets =
  targetArg === 'all'
    ? ['staging', 'production']
    : targetArg === 'staging' || targetArg === 'production'
      ? [targetArg]
      : null;

if (!targets) {
  console.error('Usage: node scripts/cf-sync-env.mjs [staging|production|all] [--dry-run]');
  process.exit(1);
}

/** @returns {Record<string, string>} */
function loadLocalStore() {
  const devVars = readEnvFile(resolve(repoRoot, 'apps/api/.dev.vars'));
  /** @type {Record<string, string>} */
  const store = { ...devVars };
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined && value !== '' && !SYNC_BLOCKLIST.has(key)) {
      store[key] = value;
    }
  }
  return store;
}

/**
 * @param {Record<string, string[] | { candidates: string[], fallback?: string }>} spec
 * @param {Record<string, string>} store
 */
function resolveBindings(spec, store) {
  /** @type {Record<string, string>} */
  const out = {};
  /** @type {string[]} */
  const missing = [];
  for (const [remoteKey, entry] of Object.entries(spec)) {
    const candidates = Array.isArray(entry) ? entry : entry.candidates;
    const fallback = Array.isArray(entry) ? undefined : entry.fallback;
    const hit = pick(store, candidates, fallback);
    if (!hit) {
      missing.push(`${remoteKey} (${candidates.join(' | ')})`);
      continue;
    }
    out[remoteKey] = hit.value;
  }
  return { bindings: out, missing };
}

/**
 * @param {string} wranglerEnv
 * @param {Record<string, string>} secrets
 */
function syncWorkerSecrets(wranglerEnv, secrets) {
  const keys = Object.keys(secrets);
  if (!keys.length) return;

  if (dryRun) {
    console.log(`  [dry-run] wrangler secret bulk → --env ${wranglerEnv}: ${keys.join(', ')}`);
    return;
  }

  const tmpPath = join(tmpdir(), `oche-worker-secrets-${wranglerEnv}-${Date.now()}.json`);
  writeFileSync(tmpPath, JSON.stringify(secrets), 'utf8');
  try {
    const r = spawnSync('npx', ['wrangler', 'secret', 'bulk', tmpPath, '--env', wranglerEnv], {
      cwd: resolve(repoRoot, 'apps/api'),
      stdio: 'inherit',
      shell: true,
      env: {
        ...process.env,
        CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID,
        CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN,
      },
    });
    if (r.status) {
      throw new Error(`wrangler secret bulk failed for --env ${wranglerEnv}`);
    }
    console.log(`  ok  Worker secrets (${wranglerEnv}): ${keys.join(', ')}`);
  } finally {
    try {
      unlinkSync(tmpPath);
    } catch {
      /* ignore */
    }
  }
}

/**
 * @param {string} project
 * @param {Record<string, string>} secrets
 */
function syncPagesSecrets(project, secrets) {
  for (const [name, value] of Object.entries(secrets)) {
    if (dryRun) {
      console.log(`  [dry-run] pages secret ${name} → project ${project}`);
      continue;
    }
    const r = spawnSync('npx', ['wrangler', 'pages', 'secret', 'put', name, '--project-name', project], {
      cwd: resolve(repoRoot, 'apps/web'),
      input: value,
      stdio: ['pipe', 'inherit', 'inherit'],
      shell: true,
      env: process.env,
    });
    if (r.status) {
      throw new Error(`wrangler pages secret put ${name} failed for ${project}`);
    }
    console.log(`  ok  Pages secret ${name} (${project})`);
  }
}

/**
 * @param {string} project
 * @param {'production' | 'preview'} deploymentKey
 * @param {Record<string, string>} vars
 */
async function syncPagesVars(project, deploymentKey, vars) {
  const keys = Object.keys(vars);
  if (!keys.length) return;

  if (dryRun) {
    console.log(`  [dry-run] Pages ${project} ${deploymentKey} vars: ${keys.join(', ')}`);
    for (const [k, v] of Object.entries(vars)) {
      console.log(`         ${k}=${v}`);
    }
    return;
  }

  const { json: getJson } = await cfAccount(`/pages/projects/${project}`);
  if (!getJson.success) {
    throw new Error(`get pages project ${project}: ${JSON.stringify(getJson.errors ?? getJson)}`);
  }

  const existingConfigs = getJson.result?.deployment_configs ?? {};
  const existingEnv = existingConfigs[deploymentKey]?.env_vars ?? {};

  /** @type {Record<string, { type: string, value: string }>} */
  const envVars = { ...existingEnv };
  for (const [key, value] of Object.entries(vars)) {
    envVars[key] = { type: 'plain_text', value };
  }

  const { json: patchJson } = await cfAccount(`/pages/projects/${project}`, {
    method: 'PATCH',
    body: JSON.stringify({
      deployment_configs: {
        ...existingConfigs,
        [deploymentKey]: {
          ...existingConfigs[deploymentKey],
          env_vars: envVars,
        },
      },
    }),
  });

  if (!patchJson.success) {
    throw new Error(`patch pages project ${project}: ${JSON.stringify(patchJson.errors ?? patchJson)}`);
  }

  console.log(`  ok  Pages vars (${project}/${deploymentKey}): ${keys.join(', ')}`);
}

async function main() {
  requireCfEnv();
  const store = loadLocalStore();

  console.log(`\n→ Cloudflare env sync${dryRun ? ' (dry-run)' : ''}\n`);

  let hadMissing = false;

  for (const env of targets) {
    const worker = WORKER_TARGETS[env];
    const pages = PAGES_TARGETS[env];

    console.log(`${env.toUpperCase()} — ${worker.label}`);

    const workerResolved = resolveBindings(worker.secrets, store);
    if (workerResolved.missing.length) {
      hadMissing = true;
      console.log(`  skip  missing Worker secrets: ${workerResolved.missing.join('; ')}`);
    } else {
      syncWorkerSecrets(worker.wranglerEnv, workerResolved.bindings);
    }

    console.log(`${env.toUpperCase()} — ${pages.label}`);

    const pagesVars = resolveBindings(pages.vars, store);
    const optionalVarKeys = new Set(['VITE_PLAUSIBLE_DOMAIN']);
    const requiredMissing = pagesVars.missing.filter((m) => !optionalVarKeys.has(m.split(' ')[0]));
    if (requiredMissing.length) {
      hadMissing = true;
      console.log(`  skip  missing Pages vars: ${requiredMissing.join('; ')}`);
    } else {
      console.log(
        `  plan  VITE_API_BASE=${pagesVars.bindings.VITE_API_BASE} (SW + runtime caching)`,
      );
      console.log(`  plan  VITE_APP_ORIGIN=${pagesVars.bindings.VITE_APP_ORIGIN}`);
      await syncPagesVars(pages.project, pages.deploymentConfig, pagesVars.bindings);
    }

    const pagesSecrets = resolveBindings(pages.secrets, store);
    if (pagesSecrets.missing.length) {
      console.log(`  skip  optional Pages secrets: ${pagesSecrets.missing.join('; ')}`);
    } else if (Object.keys(pagesSecrets.bindings).length) {
      syncPagesSecrets(pages.project, pagesSecrets.bindings);
    }

    console.log('');
  }

  if (hadMissing && !dryRun) {
    console.error('Some bindings were skipped - fill values in .env / apps/api/.dev.vars and re-run.');
    process.exit(1);
  }

  console.log(
    dryRun
      ? 'Dry-run complete. Re-run without --dry-run to upload.\n'
      : 'Sync complete. Redeploy web (npm run deploy:web:prod) so VITE_* vars and SW apiOrigin are baked into the build.\n',
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
