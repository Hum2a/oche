/**
 * RateLimiter - per-key token bucket in a Durable Object (one instance per client IP).
 * Replaces the in-memory Map so limits survive Worker isolates and colo restarts.
 */
import type { DurableObjectState } from '@cloudflare/workers-types';
import type { Env } from './env.js';

type BucketState = { tokens: number; ts: number };

export class RateLimiter {
  constructor(
    private ctx: DurableObjectState,
    _env: Env,
  ) {}

  async fetch(req: Request): Promise<Response> {
    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

    const body = (await req.json().catch(() => null)) as { limit?: number; windowMs?: number } | null;
    const limit = body?.limit ?? 60;
    const windowMs = body?.windowMs ?? 60_000;
    const now = Date.now();

    let state = (await this.ctx.storage.get<BucketState>('bucket')) ?? { tokens: limit, ts: now };
    const refill = Math.floor(((now - state.ts) / windowMs) * limit);
    state = {
      tokens: Math.min(limit, state.tokens + Math.max(0, refill)),
      ts: now,
    };

    if (state.tokens <= 0) {
      await this.ctx.storage.put('bucket', state);
      return Response.json({ allowed: false, remaining: 0 }, { status: 429 });
    }

    state.tokens -= 1;
    await this.ctx.storage.put('bucket', state);
    return Response.json({ allowed: true, remaining: state.tokens });
  }
}
