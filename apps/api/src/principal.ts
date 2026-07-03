import type { Context } from 'hono';
import { DEMO_OWNERS } from '@oche/shared';
import { resolveApiKeyOwner, type Db } from '@oche/db';
import type { Env } from './env.js';
import { verifyJwt } from './lib/jwt.js';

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

async function ownerFromJwt(c: Context): Promise<string | null> {
  const secret = (c.env as Env).OCHE_JWT_SECRET;
  if (!secret) return null;

  const auth = c.req.header('Authorization');
  const bearer = auth?.startsWith('Bearer ') ? auth.slice(7) : null;
  const queryToken = c.req.query('token');
  const token = bearer ?? queryToken;
  if (!token) return null;

  const payload = await verifyJwt(token, secret);
  return payload?.sub ?? null;
}

async function ownerFromApiKey(c: Context, db: Db | undefined, key: string): Promise<string | null> {
  const owners: Record<string, string> = { ...DEMO_OWNERS, ...extraOwners(c.env as Env) };
  if (owners[key]) return owners[key];
  if (!db) return null;
  return resolveApiKeyOwner(db, key);
}

/**
 * Resolve the request principal (owner id).
 *
 * Order: Bearer JWT (or `?token=` for WebSockets) → `x-oche-owner` / `?key=` API key.
 * API keys may be built-in demo keys, env JSON map, or hashed rows in `api_keys`.
 *
 * PRODUCTION upgrade: Neon JWT + `auth.user_id()` RLS — see docs/AUTH.md.
 */
export async function resolvePrincipal<E extends { Bindings: Env }>(
  c: Context<E>,
  db?: Db,
): Promise<string | null> {
  const fromJwt = await ownerFromJwt(c);
  if (fromJwt) return fromJwt;

  const key = c.req.header('x-oche-owner') ?? c.req.query('key');
  if (!key) return null;
  return ownerFromApiKey(c, db, key);
}
