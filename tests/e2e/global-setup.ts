import { execSync } from 'node:child_process';
import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

export default async function globalSetup() {
  config({ path: resolve(root, '.env') });
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required for e2e — copy .env.example to .env and seed the DB.');
  }
  execSync('npm run db:seed', { cwd: root, stdio: 'inherit', env: process.env });
}
