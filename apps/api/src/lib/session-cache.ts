import type { KVNamespace } from '@cloudflare/workers-types';
import type { SessionSummary } from '@oche/shared';

/** Browser `Cache-Control: max-age` for list responses. */
export const LIST_HTTP_MAX_AGE_SEC = 15;

/** Cloudflare KV minimum `expirationTtl` is 60 seconds. */
const KV_LIST_TTL_SEC = 60;

export type SessionListPayload = {
  data: SessionSummary[];
  nextCursor: string | null;
};

function versionKey(ownerId: string): string {
  return `sessions:ver:${ownerId}`;
}

function listKey(
  ownerId: string,
  ver: string,
  statusKey: string,
  cursorKey: string,
  limit: number,
): string {
  return `sessions:list:${ownerId}:${ver}:${statusKey}:${cursorKey}:${limit}`;
}

export async function getListCacheVersion(kv: KVNamespace, ownerId: string): Promise<string> {
  return (await kv.get(versionKey(ownerId))) ?? '0';
}

/** Bump list cache version so prior list keys become stale. */
export async function bumpSessionListCache(kv: KVNamespace, ownerId: string): Promise<void> {
  try {
    await kv.put(versionKey(ownerId), String(Date.now()), { expirationTtl: 86_400 });
  } catch {
    /* best-effort */
  }
}

export async function getCachedSessionList(
  kv: KVNamespace,
  ownerId: string,
  statusKey: string,
  cursorKey: string,
  limit: number,
): Promise<SessionListPayload | null> {
  try {
    const ver = await getListCacheVersion(kv, ownerId);
    const raw = await kv.get(listKey(ownerId, ver, statusKey, cursorKey, limit));
    if (!raw) return null;
    return JSON.parse(raw) as SessionListPayload;
  } catch {
    return null;
  }
}

export async function putCachedSessionList(
  kv: KVNamespace,
  ownerId: string,
  statusKey: string,
  cursorKey: string,
  limit: number,
  payload: SessionListPayload,
): Promise<void> {
  try {
    const ver = await getListCacheVersion(kv, ownerId);
    await kv.put(listKey(ownerId, ver, statusKey, cursorKey, limit), JSON.stringify(payload), {
      expirationTtl: KV_LIST_TTL_SEC,
    });
  } catch {
    /* KV cache is best-effort - never fail the API response */
  }
}
