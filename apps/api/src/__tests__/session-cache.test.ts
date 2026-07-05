import { describe, expect, it } from 'vitest';
import {
  bumpSessionListCache,
  getCachedSessionList,
  getListCacheVersion,
  putCachedSessionList,
} from '../lib/session-cache.js';

function mockKv() {
  const store = new Map<string, string>();
  return {
    get: async (key: string) => store.get(key) ?? null,
    put: async (key: string, value: string) => store.set(key, value),
    store,
  };
}

describe('session-cache', () => {
  const ownerId = '11111111-1111-1111-1111-111111111111';
  const payload = { data: [], nextCursor: null };

  it('stores and retrieves list payloads', async () => {
    const kv = mockKv();
    await putCachedSessionList(kv as never, ownerId, 'all', 'start', 20, payload);
    const hit = await getCachedSessionList(kv as never, ownerId, 'all', 'start', 20);
    expect(hit).toEqual(payload);
  });

  it('invalidates cached lists after bump', async () => {
    const kv = mockKv();
    await putCachedSessionList(kv as never, ownerId, 'all', 'start', 20, payload);
    const before = await getListCacheVersion(kv as never, ownerId);
    await bumpSessionListCache(kv as never, ownerId);
    const after = await getListCacheVersion(kv as never, ownerId);
    expect(after).not.toBe(before);
    expect(await getCachedSessionList(kv as never, ownerId, 'all', 'start', 20)).toBeNull();
  });
});
