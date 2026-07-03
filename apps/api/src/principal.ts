import type { Context } from 'hono';
import type { Env } from './env.js';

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

function extraOwners(env: Env): Record<string, string> {
  if (!env.OCHE_API_KEYS) return {};
  try {
    const parsed = JSON.parse(env.OCHE_API_KEYS) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([k, v]) => typeof k === 'string' && typeof v === 'string' && k.length > 0 && v.length > 0,
      ),
    );
  } catch {
    return {};
  }
}

export function resolvePrincipal<E extends { Bindings: Env }>(c: Context<E>): string | null {
  const key = c.req.header('x-oche-owner') ?? c.req.query('key');
  if (!key) return null;
  const owners = { ...DEMO_OWNERS, ...extraOwners(c.env) };
  return owners[key] ?? null;
}
