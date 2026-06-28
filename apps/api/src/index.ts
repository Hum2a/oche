/**
 * Oche API — Hono on Cloudflare Workers.
 * Endpoints: GET /sessions, GET /sessions/:id, POST /sessions, PATCH /sessions/:id, WS /sessions/:id/live.
 * Every DB call runs inside withPrincipal(), so RLS enforces per-owner isolation.
 */
import { createDb, players, scoreEvents, sessions, withPrincipal } from '@oche/db';
import { CreateSessionInput, PatchSessionInput } from '@oche/shared';
import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env } from './env.js';
import { rateLimit, securityHeaders } from './middleware.js';
import { resolvePrincipal } from './principal.js';

export { SessionRoom } from './session-room.js';

const app = new Hono<{ Bindings: Env; Variables: { ownerId: string } }>();

app.use('*', securityHeaders);
app.use('*', rateLimit());
app.use('*', (c, next) => cors({ origin: c.env.APP_ORIGIN, credentials: true })(c, next));

// Resolve principal once per request.
app.use('/sessions/*', async (c, next) => {
  const ownerId = resolvePrincipal(c);
  if (!ownerId) return c.json({ error: 'Unauthorised' }, 401);
  c.set('ownerId', ownerId);
  await next();
});

app.get('/health', (c) => c.json({ ok: true, env: c.env.ENVIRONMENT }));

app.get('/sessions', async (c) => {
  const db = createDb(c.env.HYPERDRIVE.connectionString);
  const rows = await withPrincipal(db, c.get('ownerId'), async (tx) => {
    const list = await tx.select().from(sessions).orderBy(desc(sessions.createdAt)).limit(50);
    return Promise.all(
      list.map(async (s) => {
        const ps = await tx.select().from(players).where(eq(players.sessionId, s.id));
        return { ...s, playerCount: ps.length };
      }),
    );
  });
  return c.json({ data: rows, nextCursor: null });
});

app.get('/sessions/:id', async (c) => {
  const id = c.req.param('id');
  const db = createDb(c.env.HYPERDRIVE.connectionString);
  const result = await withPrincipal(db, c.get('ownerId'), async (tx) => {
    const [s] = await tx.select().from(sessions).where(eq(sessions.id, id));
    if (!s) return null;
    const ps = await tx.select().from(players).where(eq(players.sessionId, id)).orderBy(players.position);
    const events = ps.length
      ? await tx
          .select()
          .from(scoreEvents)
          .where(eq(scoreEvents.playerId, ps[0]!.id))
          .orderBy(desc(scoreEvents.createdAt))
          .limit(20)
      : [];
    return { ...s, players: ps, scoreEvents: events };
  });
  return result ? c.json(result) : c.json({ error: 'Session not found' }, 404);
});

app.post('/sessions', async (c) => {
  const parsed = CreateSessionInput.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json(
      {
        error: 'Invalid body',
        issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
      422,
    );
  }
  const db = createDb(c.env.HYPERDRIVE.connectionString);
  const created = await withPrincipal(db, c.get('ownerId'), async (tx) => {
    const [s] = await tx
      .insert(sessions)
      .values({
        ownerId: c.get('ownerId'),
        title: parsed.data.title,
        status: parsed.data.status,
        videoUrl: parsed.data.videoUrl,
        videoPoster: parsed.data.videoPoster,
      })
      .returning();
    await tx.insert(players).values(parsed.data.players.map((p) => ({ ...p, sessionId: s!.id })));
    return s;
  });
  return c.json(created, 201);
});

app.patch('/sessions/:id', async (c) => {
  const id = c.req.param('id');
  const parsed = PatchSessionInput.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json(
      {
        error: 'Invalid body',
        issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
      422,
    );
  }
  const db = createDb(c.env.HYPERDRIVE.connectionString);
  const updates = await withPrincipal(db, c.get('ownerId'), async (tx) => {
    const [s] = await tx.select().from(sessions).where(eq(sessions.id, id));
    if (!s) return null;
    if (parsed.data.status) {
      await tx
        .update(sessions)
        .set({ status: parsed.data.status, updatedAt: new Date() })
        .where(eq(sessions.id, id));
    }
    const broadcasts: Array<{ playerId: string; newScore: number; delta: number }> = [];
    for (const change of parsed.data.scores ?? []) {
      const [p] = await tx
        .select()
        .from(players)
        .where(and(eq(players.id, change.playerId), eq(players.sessionId, id)));
      if (!p) continue;
      const newScore = change.set ?? p.score + (change.delta ?? 0);
      const delta = newScore - p.score;
      await tx.update(players).set({ score: newScore }).where(eq(players.id, p.id));
      await tx.insert(scoreEvents).values({ playerId: p.id, delta, newScore });
      broadcasts.push({ playerId: p.id, newScore, delta });
    }
    return { status: parsed.data.status, broadcasts };
  });
  if (!updates) return c.json({ error: 'Session not found' }, 404);

  // Fan out live updates via the Durable Object.
  const stub = c.env.SESSION_ROOM.get(c.env.SESSION_ROOM.idFromName(id));
  for (const b of updates.broadcasts) {
    await stub.fetch('https://do/broadcast', {
      method: 'POST',
      body: JSON.stringify({ type: 'score', ...b }),
    });
  }
  return c.json({ ok: true });
});

// WebSocket upgrade → routed to the per-session Durable Object.
app.get('/sessions/:id/live', (c) => {
  const id = c.req.param('id');
  const stub = c.env.SESSION_ROOM.get(c.env.SESSION_ROOM.idFromName(id));
  return stub.fetch(c.req.raw);
});

app.onError((err, c) => {
  console.error(err); // structured log; never returned to the client
  return c.json({ error: 'Internal error' }, 500);
});

export default app;
