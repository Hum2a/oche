#!/usr/bin/env node
/**
 * Fail if any public table lacks RLS enabled+forced, or if the app role can bypass RLS.
 * Requires DATABASE_URL (direct Neon connection).
 */
import './load-env.mjs';
import postgres from 'postgres';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL required');
  process.exit(2);
}
const sql = postgres(url, { prepare: false, max: 1 });

const tables = await sql`
  select relname, relrowsecurity, relforcerowsecurity
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
    and relname in ('sessions','players','score_events','api_keys')`;

let ok = true;
for (const t of tables) {
  if (!t.relrowsecurity || !t.relforcerowsecurity) {
    ok = false;
    console.error(`FAIL: ${t.relname} rls=${t.relrowsecurity} force=${t.relforcerowsecurity}`);
  } else {
    console.log(`ok: ${t.relname} (RLS enabled + forced)`);
  }
}

const [appRole] = await sql`select rolbypassrls from pg_roles where rolname = 'oche_app'`;
if (!appRole) {
  ok = false;
  console.error('FAIL: role oche_app does not exist');
} else if (appRole.rolbypassrls) {
  ok = false;
  console.error('FAIL: oche_app has BYPASSRLS');
} else {
  console.log('ok: oche_app exists and cannot bypass RLS');
}

await sql.end();
process.exit(ok ? 0 : 1);
