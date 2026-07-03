import type { KVNamespace } from '@cloudflare/workers-types';
import type { SessionSummary } from '@oche/shared';

const LIST_TTL_SEC = 15;

export type SessionListPayload = {
  data: SessionSummary[];
  nextCursor: string | null;
};

function versionKey(ownerId: string): string {
  return `sessions:ver:${ownerId}`;
}

function listKey(ownerId: string, ver: string, cursorKey: string, limit: number): string {
  return `sessions:list:${ownerId}:${ver}:${cursorKey}:${limit}`;
}

export async function getListCacheVersion(kv: KVNamespace, ownerId: string): Promise<string> {
  return (await kv.get(versionKey(ownerId))) ?? '0';
}

/** Bump list cache version so prior list keys become stale. */
export async function bumpSessionListCache(kv: KVNamespace, ownerId: string): Promise<void> {
  await kv.put(versionKey(ownerId), String(Date.now()), { expirationTtl: 86_400 });
}

export async function getCachedSessionList(
  kv: KVNamespace,
  ownerId: string,
  cursorKey: string,
  limit: number,
): Promise<SessionListPayload | null> {
  const ver = await getListCacheVersion(kv, ownerId);
  const raw = await kv.get(listKey(ownerId, ver, cursorKey, limit));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionListPayload;
  } catch {
    return null;
  }
}

export async function putCachedSessionList(
  kv: KVNamespace,
  ownerId: string,
  cursorKey: string,
  limit: number,
  payload: SessionListPayload,
): Promise<void> {
  const ver = await getListCacheVersion(kv, ownerId);
  await kv.put(listKey(ownerId, ver, cursorKey, limit), JSON.stringify(payload), {
    expirationTtl: LIST_TTL_SEC,
  });
}
