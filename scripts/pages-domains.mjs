#!/usr/bin/env node
/**
 * Attach custom domains to Cloudflare Pages projects (idempotent).
 * Requires CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN in env or .env.
 *
 * Usage: node scripts/pages-domains.mjs [staging|production|all]
 */
import { PAGES_PROJECTS } from './domains.mjs';
import { cfAccount, requireCfEnv } from './cloudflare-api.mjs';

const target = process.argv[2] ?? 'all';
const targets =
  target === 'all'
    ? ['staging', 'production']
    : target === 'staging' || target === 'production'
      ? [target]
      : null;

if (!targets) {
  console.error('Usage: node scripts/pages-domains.mjs [staging|production|all]');
  process.exit(1);
}

requireCfEnv();

async function listDomains(projectName) {
  const { json } = await cfAccount(`/pages/projects/${projectName}/domains`);
  if (!json.success) {
    throw new Error(`list domains (${projectName}): ${JSON.stringify(json.errors ?? json)}`);
  }
  return json.result ?? [];
}

async function attachDomain(projectName, domain) {
  const existing = await listDomains(projectName);
  if (existing.some((d) => d.name === domain)) {
    console.log(`  ok  ${domain} already on Pages project "${projectName}"`);
    return;
  }

  const { json } = await cfAccount(`/pages/projects/${projectName}/domains`, {
    method: 'POST',
    body: JSON.stringify({ name: domain }),
  });

  if (json.success) {
    console.log(`  add ${domain} -> Pages project "${projectName}"`);
    return;
  }

  const msg = JSON.stringify(json.errors ?? json);
  if (/already exists|duplicate|80000/i.test(msg)) {
    console.log(`  ok  ${domain} already registered (${projectName})`);
    return;
  }

  throw new Error(`attach ${domain} (${projectName}): ${msg}`);
}

console.log('\n→ Pages custom domains\n');

for (const env of targets) {
  const { name, domain } = PAGES_PROJECTS[env];
  console.log(`${env}:`);
  await attachDomain(name, domain);
}

console.log('\nDone. Run npm run verify:urls after DNS propagates.\n');
