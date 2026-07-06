#!/usr/bin/env node
/**
 * Create Cloudflare DNS CNAMEs for Oche app + API hostnames (idempotent).
 * Requires CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, and zone humza-butt.space on the account.
 *
 * Usage: node scripts/dns-setup.mjs [staging|production|all]
 */
import { PAGES_PROJECTS, WORKER_SCRIPTS, ZONE_NAME } from './domains.mjs';
import {
  cfAccount,
  getPagesSubdomain,
  getWorkersSubdomain,
  getZoneId,
  requireCfEnv,
  upsertCname,
} from './cloudflare-api.mjs';

const target = process.argv[2] ?? 'all';
const targets =
  target === 'all'
    ? ['staging', 'production']
    : target === 'staging' || target === 'production'
      ? [target]
      : null;

if (!targets) {
  console.error('Usage: node scripts/dns-setup.mjs [staging|production|all]');
  process.exit(1);
}

requireCfEnv();

console.log(`\n→ DNS CNAMEs (${ZONE_NAME})\n`);

const zoneId = await getZoneId();
const workersSub = await getWorkersSubdomain();

for (const env of targets) {
  console.log(`${env}:`);
  const pages = PAGES_PROJECTS[env];
  const worker = WORKER_SCRIPTS[env];
  const pagesTarget = await getPagesSubdomain(pages.name);
  const workerTarget = `${worker.name}.${workersSub}.workers.dev`;
  await upsertCname(zoneId, pages.domain, pagesTarget);
  await upsertCname(zoneId, worker.domain, workerTarget);
}

console.log('\nDone. Allow a minute for DNS, then: npm run pages:domains && npm run verify:urls\n');
