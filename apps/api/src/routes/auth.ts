import { CreateApiKeyInput } from '@oche/shared';
import { Hono } from 'hono';
import type { Env } from '../env.js';
import { readJsonBody, validationError } from '../lib/errors.js';
import { getDb } from '../lib/db.js';
import { signJwt } from '../lib/jwt.js';
import { resolvePrincipal } from '../principal.js';
import { createApiKey, listApiKeys, revokeApiKey } from '../services/api-keys.js';

export type AuthVariables = { ownerId: string };

const auth = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

/** Exchange an API key for a short-lived JWT (Bearer auth for REST + WebSocket). */
auth.post('/token', async (c) => {
  const db = getDb(c.env);
  const ownerId = await resolvePrincipal(c, db);
  if (!ownerId) return c.json({ error: 'Unauthorised' }, 401);

  const secret = c.env.OCHE_JWT_SECRET;
  if (!secret) return c.json({ error: 'JWT auth is not configured' }, 503);

  const expiresIn = 3600;
  const token = await signJwt(ownerId, secret, expiresIn);
  return c.json({ token, expiresIn, ownerId });
});

auth.use('*', async (c, next) => {
  const db = getDb(c.env);
  const ownerId = await resolvePrincipal(c, db);
  if (!ownerId) return c.json({ error: 'Unauthorised' }, 401);
  c.set('ownerId', ownerId);
  await next();
});

auth.get('/me', (c) => c.json({ ownerId: c.get('ownerId') }));

auth.get('/keys', async (c) => {
  const rows = await listApiKeys(getDb(c.env), c.get('ownerId'));
  return c.json({
    data: rows.map((r) => ({
      id: r.id,
      label: r.label,
      keyPrefix: r.keyPrefix,
      createdAt: r.createdAt.toISOString(),
      revokedAt: r.revokedAt?.toISOString() ?? null,
    })),
  });
});

auth.post('/keys', async (c) => {
  const parsed = CreateApiKeyInput.safeParse(await readJsonBody(c));
  if (!parsed.success) return validationError(c, parsed.error);

  const created = await createApiKey(getDb(c.env), c.get('ownerId'), parsed.data);
  return c.json(
    {
      id: created.id,
      label: created.label,
      key: created.key,
      keyPrefix: created.keyPrefix,
      createdAt: created.createdAt.toISOString(),
    },
    201,
  );
});

auth.delete('/keys/:id', async (c) => {
  const ok = await revokeApiKey(getDb(c.env), c.get('ownerId'), c.req.param('id'));
  if (!ok) return c.json({ error: 'API key not found' }, 404);
  return c.json({ ok: true as const });
});

export { auth };
