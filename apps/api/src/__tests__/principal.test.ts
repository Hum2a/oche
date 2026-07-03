import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import type { Env } from '../env.js';
import { signJwt } from '../lib/jwt.js';
import { resolvePrincipal } from '../principal.js';

function appWithEnv(env: Partial<Env>) {
  const app = new Hono<{ Bindings: Env }>();
  app.get('/', async (c) => c.json({ ownerId: await resolvePrincipal(c) }));
  return { app, env: env as Env };
}

describe('resolvePrincipal', () => {
  it('resolves built-in demo keys', async () => {
    const { app, env } = appWithEnv({});
    const res = await app.request('/', { headers: { 'x-oche-owner': 'demo-key-a' } }, env);
    expect(await res.json()).toEqual({ ownerId: '11111111-1111-1111-1111-111111111111' });
  });

  it('merges OCHE_API_KEYS from env', async () => {
    const customKey = 'oche_testkey123';
    const ownerId = '33333333-3333-3333-3333-333333333333';
    const { app, env } = appWithEnv({
      OCHE_API_KEYS: JSON.stringify({ [customKey]: ownerId }),
    } as Env);
    const res = await app.request('/', { headers: { 'x-oche-owner': customKey } }, env);
    expect(await res.json()).toEqual({ ownerId });
  });

  it('returns null for unknown keys', async () => {
    const { app, env } = appWithEnv({});
    const res = await app.request('/', { headers: { 'x-oche-owner': 'invalid' } }, env);
    expect(await res.json()).toEqual({ ownerId: null });
  });

  it('resolves Bearer JWT', async () => {
    const secret = 'jwt-test-secret';
    const ownerId = '11111111-1111-1111-1111-111111111111';
    const token = await signJwt(ownerId, secret, 60);
    const { app, env } = appWithEnv({ OCHE_JWT_SECRET: secret } as Env);
    const res = await app.request('/', { headers: { Authorization: `Bearer ${token}` } }, env);
    expect(await res.json()).toEqual({ ownerId });
  });
});
