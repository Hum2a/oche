import { createDb, type Db } from '@oche/db';
import type { Env } from '../env.js';

/** Runtime DB URL: Hyperdrive in deployed envs, DATABASE_URL from .dev.vars locally. */
export function getConnectionString(env: Env): string {
  const url = env.HYPERDRIVE?.connectionString ?? env.DATABASE_URL;
  if (!url) {
    throw new Error('Database not configured (set HYPERDRIVE or DATABASE_URL in .dev.vars)');
  }
  return url;
}

export function getDb(env: Env): Db {
  return createDb(getConnectionString(env));
}
