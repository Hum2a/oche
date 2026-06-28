import type { MiddlewareHandler } from 'hono';

export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
};

/** Tiny in-memory token bucket per colo. Production: use a Durable Object or KV. */
const buckets = new Map<string, { tokens: number; ts: number }>();
export const rateLimit =
  (limit = 60, windowMs = 60_000): MiddlewareHandler =>
  async (c, next) => {
    const ip = c.req.header('cf-connecting-ip') ?? 'anon';
    const now = Date.now();
    const b = buckets.get(ip) ?? { tokens: limit, ts: now };
    const refill = Math.floor(((now - b.ts) / windowMs) * limit);
    b.tokens = Math.min(limit, b.tokens + Math.max(0, refill));
    b.ts = now;
    if (b.tokens <= 0) {
      buckets.set(ip, b);
      return c.json({ error: 'Rate limit exceeded' }, 429);
    }
    b.tokens -= 1;
    buckets.set(ip, b);
    await next();
  };
