/**
 * Resolve a plaintext API key to an owner id via the api_keys table.
 * Uses a dedicated GUC so RLS only exposes the matching hash row.
 */
import { sql } from 'drizzle-orm';
import { apiKeys } from './schema.js';
import type { Db } from './client.js';

export async function hashApiKey(plaintext: string): Promise<string> {
  const data = new TextEncoder().encode(plaintext);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function resolveApiKeyOwner(db: Db, plaintext: string): Promise<string | null> {
  const keyHash = await hashApiKey(plaintext);
  return db.transaction(async (tx) => {
    await tx.execute(sql`set local role oche_app`);
    await tx.execute(sql`select set_config('app.api_key_hash', ${keyHash}, true)`);
    const [row] = await tx.select({ ownerId: apiKeys.ownerId }).from(apiKeys).limit(1);
    return row?.ownerId ?? null;
  });
}

export function generateApiKeyPlaintext(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `oche_${hex}`;
}
