/**
 * Drop and recreate schema for local/staging only.
 * Refuses to run if DATABASE_URL looks like production.
 */
import '../load-env.js';
import { createDb } from './client.js';
import { sql } from 'drizzle-orm';

const PROD_HINTS = ['prod', 'production', 'main-branch', '-prod.'];

function looksLikeProd(url: string): boolean {
  const lower = url.toLowerCase();
  return PROD_HINTS.some((h) => lower.includes(h));
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required');
  if (looksLikeProd(url)) {
    throw new Error('Refusing db:reset — DATABASE_URL looks like production. Use a local or staging URL.');
  }

  const db = createDb(url);
  await db.execute(sql`DROP SCHEMA public CASCADE`);
  await db.execute(sql`CREATE SCHEMA public`);
  await db.execute(sql`GRANT ALL ON SCHEMA public TO public`);

  console.warn('Schema reset. Run db:migrate && db:seed next.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
