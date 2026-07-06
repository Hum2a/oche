import { config as loadEnv } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'drizzle-kit';

loadEnv({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../.env') });

/**
 * DATABASE_URL is a DIRECT Neon connection string (not Hyperdrive) used only for
 * migrations and seeding. Swap it per environment:
 *   db:migrate            -> DATABASE_URL
 *   db:migrate:staging    -> DATABASE_URL_STAGING
 *   db:migrate:prod       -> DATABASE_URL_PROD
 *   db:seed:staging       -> DATABASE_URL_STAGING
 *   db:seed:prod          -> DATABASE_URL_PROD
 */
export default defineConfig({
  schema: './src/schema.ts',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL! },
  // Entities Drizzle is allowed to manage (so it doesn't try to drop Neon's roles):
  entities: { roles: { provider: 'neon' } },
  verbose: true,
  strict: true,
});
