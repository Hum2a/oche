import type { Context } from 'hono';

/**
 * Resolve the request principal (owner id).
 *
 * TAKE-HOME STAND-IN: a signed `x-oche-owner` header / API key maps to an owner uuid.
 * PRODUCTION: verify a JWT (e.g. Neon Auth / OIDC) and read the subject; feed it to RLS
 * via `auth.user_id()` instead of the GUC. See docs/RLS.md.
 */
const DEMO_OWNERS: Record<string, string> = {
  'demo-key-a': '11111111-1111-1111-1111-111111111111',
  'demo-key-b': '22222222-2222-2222-2222-222222222222',
};

export function resolvePrincipal(c: Context): string | null {
  const key = c.req.header('x-oche-owner') ?? c.req.query('key');
  if (!key) return null;
  return DEMO_OWNERS[key] ?? null;
}
