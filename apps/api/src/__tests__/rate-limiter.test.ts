import { describe, expect, it } from 'vitest';
import { RateLimiter } from '../rate-limiter.js';

describe('RateLimiter', () => {
  it('allows requests within the bucket', async () => {
    const storage = new Map<string, unknown>();
    const ctx = {
      storage: {
        get: async (k: string) => storage.get(k),
        put: async (k: string, v: unknown) => storage.set(k, v),
      },
    };
    const limiter = new RateLimiter(ctx as never, {} as never);

    const res = await limiter.fetch(
      new Request('https://rate-limiter/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ limit: 2, windowMs: 60_000 }),
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ allowed: true, remaining: 1 });
  });

  it('returns 429 when bucket is empty', async () => {
    const storage = new Map<string, unknown>([['bucket', { tokens: 0, ts: Date.now() }]]);
    const ctx = {
      storage: {
        get: async (k: string) => storage.get(k),
        put: async (k: string, v: unknown) => storage.set(k, v),
      },
    };
    const limiter = new RateLimiter(ctx as never, {} as never);

    const res = await limiter.fetch(
      new Request('https://rate-limiter/check', {
        method: 'POST',
        body: JSON.stringify({ limit: 60, windowMs: 60_000 }),
      }),
    );
    expect(res.status).toBe(429);
  });
});
