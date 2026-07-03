import { sql } from 'drizzle-orm';
import type { Context, MiddlewareHandler } from 'hono';
import type { Env } from './env.js';
import { getDb } from './lib/db.js';

/** Assign X-Trace-Id (cf-ray when present) for structured log correlation. */
export const traceMiddleware: MiddlewareHandler<{ Bindings: Env; Variables: { traceId: string } }> = async (
  c,
  next,
) => {
  const traceId = c.req.header('cf-ray') ?? crypto.randomUUID();
  c.set('traceId', traceId);
  c.header('X-Trace-Id', traceId);
  await next();
};

const buckets = new Map<string, { tokens: number; ts: number }>();

async function checkDoRateLimit(
  c: Context<{ Bindings: Env }>,
  ip: string,
  limit: number,
  windowMs: number,
): Promise<{ allowed: boolean; remaining?: number }> {
  const ns = c.env.RATE_LIMITER;
  if (!ns) return checkMemoryRateLimit(ip, limit, windowMs);

  const stub = ns.get(ns.idFromName(ip));
  const res = await stub.fetch('https://rate-limiter/check', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ limit, windowMs }),
  });
  const body = (await res.json()) as { allowed: boolean; remaining?: number };
  return { allowed: body.allowed, remaining: body.remaining };
}

function checkMemoryRateLimit(ip: string, limit: number, windowMs: number): { allowed: boolean } {
  const now = Date.now();
  const b = buckets.get(ip) ?? { tokens: limit, ts: now };
  const refill = Math.floor(((now - b.ts) / windowMs) * limit);
  b.tokens = Math.min(limit, b.tokens + Math.max(0, refill));
  b.ts = now;
  if (b.tokens <= 0) {
    buckets.set(ip, b);
    return { allowed: false };
  }
  b.tokens -= 1;
  buckets.set(ip, b);
  return { allowed: true };
}

export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  c.header('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
};

/** Reject oversized JSON bodies before parsing. */
export const bodySizeLimit =
  (maxBytes = 32_768): MiddlewareHandler =>
  async (c, next) => {
    const len = Number(c.req.header('content-length') ?? 0);
    if (len > maxBytes) return c.json({ error: 'Request body too large' }, 413);
    await next();
  };

/** Token bucket per IP — Durable Object when bound, in-memory fallback for tests. */
export const rateLimit =
  (limit = 60, windowMs = 60_000): MiddlewareHandler<{ Bindings: Env }> =>
  async (c, next) => {
    if (c.req.path === '/health' || c.req.path === '/openapi.json') return next();

    const ip = c.req.header('cf-connecting-ip') ?? 'anon';
    const { allowed, remaining } = await checkDoRateLimit(c, ip, limit, windowMs);
    if (!allowed) {
      c.header('Retry-After', String(Math.ceil(windowMs / 1000)));
      return c.json({ error: 'Rate limit exceeded' }, 429);
    }
    if (remaining !== undefined) c.header('X-RateLimit-Remaining', String(remaining));
    await next();
  };

export async function healthHandler(c: Context<{ Bindings: Env; Variables: { traceId: string } }>) {
  const deep = c.req.query('deep') === '1';
  if (!deep) return c.json({ ok: true, env: c.env.ENVIRONMENT });

  try {
    const db = getDb(c.env);
    await db.execute(sql`select 1 as ok`);
    return c.json({ ok: true, env: c.env.ENVIRONMENT, db: 'ok' });
  } catch {
    return c.json({ ok: false, env: c.env.ENVIRONMENT, db: 'error' }, 503);
  }
}
