/** Load repo-root `.env` for root-level CLI scripts (doctor, rls-check, etc.). */
import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env') });
