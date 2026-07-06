#!/usr/bin/env node
/** Shared Cloudflare API helpers for deploy scripts. */
import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZONE_NAME } from './domains.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
config({ path: resolve(repoRoot, '.env') });

export function requireCfEnv() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token) {
    console.error('Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN (set in .env or CI secrets).');
    process.exit(1);
  }
  return { accountId, token };
}

export async function cf(path, init = {}) {
  const { token } = requireCfEnv();
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  const json = await res.json();
  return { res, json };
}

export async function cfAccount(path, init = {}) {
  const { accountId } = requireCfEnv();
  return cf(`/accounts/${accountId}${path}`, init);
}

let zoneIdCache = null;

export async function getZoneId(zoneName = process.env.CLOUDFLARE_ZONE_NAME ?? ZONE_NAME) {
  if (zoneIdCache) return zoneIdCache;
  const explicit = process.env.CLOUDFLARE_ZONE_ID;
  if (explicit) {
    zoneIdCache = explicit;
    return zoneIdCache;
  }
  const { json } = await cf(`/zones?name=${encodeURIComponent(zoneName)}`);
  if (!json.success || !json.result?.length) {
    throw new Error(
      `Cloudflare zone not found: ${zoneName}. Add CLOUDFLARE_ZONE_ID to .env or create the zone.`,
    );
  }
  zoneIdCache = json.result[0].id;
  return zoneIdCache;
}

export async function getWorkersSubdomain() {
  const { json } = await cfAccount('/workers/subdomain');
  if (!json.success) {
    throw new Error(`workers subdomain: ${JSON.stringify(json.errors ?? json)}`);
  }
  return json.result?.subdomain;
}

export async function getPagesSubdomain(projectName) {
  const { json } = await cfAccount(`/pages/projects/${projectName}`);
  if (!json.success) {
    throw new Error(`pages project "${projectName}": ${JSON.stringify(json.errors ?? json)}`);
  }
  const sub = json.result?.subdomain;
  if (!sub) throw new Error(`Pages project "${projectName}" has no subdomain - deploy once first.`);
  return sub.endsWith('.pages.dev') ? sub : `${sub}.pages.dev`;
}

export async function listDnsRecords(zoneId, name) {
  const { json } = await cf(`/zones/${zoneId}/dns_records?type=CNAME&name=${encodeURIComponent(name)}`);
  if (!json.success) throw new Error(`list DNS: ${JSON.stringify(json.errors ?? json)}`);
  return json.result ?? [];
}

export async function upsertCname(zoneId, fqdn, target, proxied = true) {
  const existing = await listDnsRecords(zoneId, fqdn);
  const body = { type: 'CNAME', name: fqdn, content: target, proxied, ttl: 1 };

  if (existing.some((r) => r.content === target)) {
    console.log(`  ok  ${fqdn} -> ${target}`);
    return;
  }

  if (existing.length) {
    const { json } = await cf(`/zones/${zoneId}/dns_records/${existing[0].id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    if (!json.success) throw new Error(`update ${fqdn}: ${JSON.stringify(json.errors ?? json)}`);
    console.log(`  upd ${fqdn} -> ${target}`);
    return;
  }

  const { json } = await cf(`/zones/${zoneId}/dns_records`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  if (!json.success) {
    const msg = JSON.stringify(json.errors ?? json);
    if (/81062|managed by Workers/i.test(msg)) {
      console.log(`  ok  ${fqdn} (Workers-managed DNS already exists)`);
      return;
    }
    throw new Error(`create ${fqdn}: ${msg}`);
  }
  console.log(`  add ${fqdn} -> ${target}`);
}
