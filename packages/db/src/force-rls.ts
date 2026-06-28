/**
 * Apply FORCE ROW LEVEL SECURITY + oche_app grants (cross-platform; no psql required).
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import '../load-env.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');

const sqlPath = resolve(dirname(fileURLToPath(import.meta.url)), '../migrations/zzzz_force_rls.sql');
const body = readFileSync(sqlPath, 'utf8');

const db = postgres(url, { prepare: false, max: 1 });
await db.unsafe(body);
await db.end();

console.warn('FORCE RLS + oche_app grants applied.');
