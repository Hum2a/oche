import { CreateSessionInput, PatchSessionInput } from '@oche/shared';
import { Hono } from 'hono';
import type { Env } from '../env.js';
import type { AppVariables } from '../app.js';
import { enrichSession, enrichSummary } from '../lib/enrich-media.js';
import { readJsonBody, validationError } from '../lib/errors.js';
import { getDb } from '../lib/db.js';
import { parseListQuery } from '../lib/pagination.js';
import { isSessionId } from '../lib/session-id.js';
import {
  bumpSessionListCache,
  getCachedSessionList,
  LIST_HTTP_MAX_AGE_SEC,
  putCachedSessionList,
} from '../lib/session-cache.js';
import {
  createSession,
  getSession,
  listSessions,
  notifySessionRoom,
  patchSession,
} from '../services/sessions.js';
import { resolvePrincipal } from '../principal.js';

export type ApiVariables = AppVariables & { ownerId: string };

const sessions = new Hono<{ Bindings: Env; Variables: ApiVariables }>();

sessions.use('*', async (c, next) => {
  const ownerId = await resolvePrincipal(c, getDb(c.env));
  if (!ownerId) return c.json({ error: 'Unauthorised' }, 401);
  c.set('ownerId', ownerId);
  await next();
});

sessions.get('/', async (c) => {
  const ownerId = c.get('ownerId');
  const { limit, cursor, status } = parseListQuery(c.req.url);
  const cursorKey = cursor ? `${cursor.createdAt}:${cursor.id}` : 'start';
  const statusKey = status ?? 'all';

  if (c.env.CACHE) {
    const cached = await getCachedSessionList(c.env.CACHE, ownerId, statusKey, cursorKey, limit);
    if (cached) {
      c.header('Cache-Control', `private, max-age=${LIST_HTTP_MAX_AGE_SEC}`);
      c.header('X-Cache', 'HIT');
      return c.json(cached);
    }
  }

  const db = getDb(c.env);
  const result = await listSessions(db, ownerId, { limit, cursor, status });
  const origin = new URL(c.req.url).origin;
  const data = await Promise.all(result.data.map((s) => enrichSummary(origin, c.env, s)));
  const payload = { data, nextCursor: result.nextCursor };

  if (c.env.CACHE) await putCachedSessionList(c.env.CACHE, ownerId, statusKey, cursorKey, limit, payload);

  c.header('Cache-Control', `private, max-age=${LIST_HTTP_MAX_AGE_SEC}`);
  c.header('X-Cache', 'MISS');
  return c.json(payload);
});

/** Must be registered before `/:id` so `live` is not captured as an id. */
sessions.get('/:id/live', (c) => {
  const stub = c.env.SESSION_ROOM.get(c.env.SESSION_ROOM.idFromName(c.req.param('id')));
  return stub.fetch(c.req.raw);
});

sessions.get('/:id', async (c) => {
  const id = c.req.param('id');
  if (!isSessionId(id)) return c.json({ error: 'Session not found' }, 404);

  const db = getDb(c.env);
  const session = await getSession(db, c.get('ownerId'), id);
  if (!session) return c.json({ error: 'Session not found' }, 404);
  const origin = new URL(c.req.url).origin;
  return c.json(await enrichSession(origin, c.env, session));
});

sessions.post('/', async (c) => {
  const parsed = CreateSessionInput.safeParse(await readJsonBody(c));
  if (!parsed.success) return validationError(c, parsed.error);

  const ownerId = c.get('ownerId');
  const db = getDb(c.env);
  const created = await createSession(db, ownerId, parsed.data);
  if ('error' in created) return c.json({ error: created.error }, created.status);
  if (c.env.CACHE) await bumpSessionListCache(c.env.CACHE, ownerId);

  const origin = new URL(c.req.url).origin;
  return c.json(await enrichSession(origin, c.env, created), 201);
});

sessions.patch('/:id', async (c) => {
  const parsed = PatchSessionInput.safeParse(await readJsonBody(c));
  if (!parsed.success) return validationError(c, parsed.error);

  const id = c.req.param('id');
  if (!isSessionId(id)) return c.json({ error: 'Session not found' }, 404);

  const ownerId = c.get('ownerId');
  const db = getDb(c.env);
  const result = await patchSession(db, ownerId, id, parsed.data);

  if (result === null) return c.json({ error: 'Session not found' }, 404);
  if ('error' in result) return c.json({ error: result.error }, result.status);

  if (c.env.CACHE) await bumpSessionListCache(c.env.CACHE, ownerId);

  const stub = c.env.SESSION_ROOM.get(c.env.SESSION_ROOM.idFromName(id));
  await notifySessionRoom(stub, result.broadcasts);

  return c.json({ ok: true as const });
});

export { sessions };
