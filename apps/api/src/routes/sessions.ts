import { CreateSessionInput, PatchSessionInput } from '@oche/shared';
import { Hono } from 'hono';
import type { Env } from '../env.js';
import { enrichSession, enrichSummary } from '../lib/enrich-media.js';
import { readJsonBody, validationError } from '../lib/errors.js';
import { getDb } from '../lib/db.js';
import { parseListQuery } from '../lib/pagination.js';
import {
  createSession,
  getSession,
  listSessions,
  notifySessionRoom,
  patchSession,
} from '../services/sessions.js';
import { resolvePrincipal } from '../principal.js';

export type ApiVariables = { ownerId: string };

const sessions = new Hono<{ Bindings: Env; Variables: ApiVariables }>();

sessions.use('*', async (c, next) => {
  const ownerId = await resolvePrincipal(c, getDb(c.env));
  if (!ownerId) return c.json({ error: 'Unauthorised' }, 401);
  c.set('ownerId', ownerId);
  await next();
});

sessions.get('/', async (c) => {
  const { limit, cursor } = parseListQuery(c.req.url);
  const db = getDb(c.env);
  const result = await listSessions(db, c.get('ownerId'), { limit, cursor });
  const origin = new URL(c.req.url).origin;
  const data = await Promise.all(result.data.map((s) => enrichSummary(origin, c.env, s)));
  c.header('Cache-Control', 'private, max-age=15');
  return c.json({ data, nextCursor: result.nextCursor });
});

/** Must be registered before `/:id` so `live` is not captured as an id. */
sessions.get('/:id/live', (c) => {
  const stub = c.env.SESSION_ROOM.get(c.env.SESSION_ROOM.idFromName(c.req.param('id')));
  return stub.fetch(c.req.raw);
});

sessions.get('/:id', async (c) => {
  const db = getDb(c.env);
  const session = await getSession(db, c.get('ownerId'), c.req.param('id'));
  if (!session) return c.json({ error: 'Session not found' }, 404);
  const origin = new URL(c.req.url).origin;
  return c.json(await enrichSession(origin, c.env, session));
});

sessions.post('/', async (c) => {
  const parsed = CreateSessionInput.safeParse(await readJsonBody(c));
  if (!parsed.success) return validationError(c, parsed.error);

  const db = getDb(c.env);
  const created = await createSession(db, c.get('ownerId'), parsed.data);
  const origin = new URL(c.req.url).origin;
  return c.json(await enrichSession(origin, c.env, created), 201);
});

sessions.patch('/:id', async (c) => {
  const parsed = PatchSessionInput.safeParse(await readJsonBody(c));
  if (!parsed.success) return validationError(c, parsed.error);

  const id = c.req.param('id');
  const db = getDb(c.env);
  const result = await patchSession(db, c.get('ownerId'), id, parsed.data);

  if (result === null) return c.json({ error: 'Session not found' }, 404);
  if ('error' in result) return c.json({ error: result.error }, result.status);

  const stub = c.env.SESSION_ROOM.get(c.env.SESSION_ROOM.idFromName(id));
  await notifySessionRoom(stub, result.broadcasts);

  return c.json({ ok: true as const });
});

export { sessions };
