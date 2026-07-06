#!/usr/bin/env node
/**
 * Smoke-check that staging/production app + API URLs respond.
 * Usage: node scripts/verify-deploy-urls.mjs [staging|production|all]
 */
import { APP_URLS, API_URLS, ZONE_NAME } from './domains.mjs';

const target = process.argv[2] ?? 'all';
const targets =
  target === 'all'
    ? ['staging', 'production']
    : target === 'staging' || target === 'production'
      ? [target]
      : null;

if (!targets) {
  console.error('Usage: node scripts/verify-deploy-urls.mjs [staging|production|all]');
  process.exit(1);
}

function hostnameFrom(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

async function check(label, url, expectHtml = false) {
  try {
    const res = await fetch(url, { redirect: 'follow' });
    let ok = res.ok;
    let detail = String(res.status);
    if (res.status === 404 && expectHtml) {
      ok = false;
      detail =
        '404 - deploy the SPA (npm run build:web:staging && npm run deploy:staging -w apps/web, or push main)';
    } else if (expectHtml && ok) {
      const text = await res.text();
      if (!text.includes('Oche') && !text.includes('id="root"')) {
        return { label, url, ok: false, detail: 'unexpected body' };
      }
    }
    return { label, url, ok, detail };
  } catch (err) {
    const cause = err instanceof Error && 'cause' in err ? err.cause : err;
    const code = cause && typeof cause === 'object' && 'code' in cause ? String(cause.code) : '';
    const host = hostnameFrom(url);
    if (code === 'ENOTFOUND') {
      return {
        label,
        url,
        ok: false,
        detail: `DNS not found for ${host} - run npm run dns:setup (zone ${ZONE_NAME})`,
      };
    }
    return { label, url, ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}

console.log('\n→ verify deploy URLs\n');

let failed = 0;
for (const env of targets) {
  const checks = [
    await check(`${env} app`, APP_URLS[env], true),
    await check(`${env} api /health`, `${API_URLS[env]}/health`),
  ];
  for (const row of checks) {
    const mark = row.ok ? 'ok' : 'FAIL';
    console.log(`  [${mark}] ${row.label}: ${row.url} (${row.detail})`);
    if (!row.ok) failed += 1;
  }
}

console.log('');
if (failed) {
  console.error(`${failed} check(s) failed.`);
  console.error('Fix: npm run dns:setup && npm run pages:domains (needs CLOUDFLARE_* in .env)');
  process.exit(1);
}

console.log('All URLs reachable.\n');
