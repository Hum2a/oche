/**
 * Load repo-root `.env` for drizzle-kit, seed, reset, and other CLI scripts.
 * npm does not inject `.env` automatically - this must run before reading process.env.
 */
import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
config({ path: resolve(repoRoot, '.env') });
