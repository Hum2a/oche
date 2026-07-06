import { players, scoreEvents, sessions, withPrincipal, type Db } from '@oche/db';
import type { CreateSessionInput, PatchSessionInput, WsServerMessage } from '@oche/shared';
import { applyScoreChange, scoreBoundsForTitle } from '@oche/shared';
import { and, desc, eq, inArray, lt, or, sql } from 'drizzle-orm';
import { encodeCursor, type ListCursor } from '../lib/pagination.js';
import { serializeSession, serializeSessionSummary } from '../lib/serialize.js';

export async function listSessions(
  db: Db,
  ownerId: string,
  opts: { limit: number; cursor: ListCursor | null; status?: 'active' | 'completed' | null },
) {
  return withPrincipal(db, ownerId, async (tx) => {
    const cursorDate = opts.cursor ? new Date(opts.cursor.createdAt) : null;
    const cursorFilter =
      opts.cursor && cursorDate
        ? or(
            lt(sessions.createdAt, cursorDate),
            and(eq(sessions.createdAt, cursorDate), lt(sessions.id, opts.cursor!.id)),
          )
        : undefined;

    const statusFilter = opts.status ? eq(sessions.status, opts.status) : undefined;
    const whereClause =
      cursorFilter && statusFilter ? and(cursorFilter, statusFilter) : (cursorFilter ?? statusFilter);

    const list = await tx
      .select()
      .from(sessions)
      .where(whereClause)
      .orderBy(desc(sessions.createdAt), desc(sessions.id))
      .limit(opts.limit + 1);

    const page = list.slice(0, opts.limit);
    const hasMore = list.length > opts.limit;

    const data = await Promise.all(
      page.map(async (s) => {
        const ps = await tx.select().from(players).where(eq(players.sessionId, s.id));
        return serializeSessionSummary(s, ps.length);
      }),
    );

    const last = page.at(-1);
    const nextCursor =
      hasMore && last ? encodeCursor({ createdAt: last.createdAt.toISOString(), id: last.id }) : null;

    return { data, nextCursor };
  });
}

export async function getSession(db: Db, ownerId: string, sessionId: string) {
  return withPrincipal(db, ownerId, async (tx) => {
    const [s] = await tx.select().from(sessions).where(eq(sessions.id, sessionId));
    if (!s) return null;

    const ps = await tx
      .select()
      .from(players)
      .where(eq(players.sessionId, sessionId))
      .orderBy(players.position);

    const playerIds = ps.map((p) => p.id);
    const events =
      playerIds.length > 0
        ? await tx
            .select()
            .from(scoreEvents)
            .where(inArray(scoreEvents.playerId, playerIds))
            .orderBy(desc(scoreEvents.createdAt))
            .limit(50)
        : [];

    return serializeSession(s, ps, events);
  });
}

export async function createSession(db: Db, ownerId: string, input: CreateSessionInput) {
  return withPrincipal(db, ownerId, async (tx) => {
    const scoreBounds = scoreBoundsForTitle(input.title);
    for (const player of input.players) {
      const result = applyScoreChange(0, { set: player.score }, scoreBounds);
      if (!result.ok) return { error: result.error, status: 422 as const };
    }

    const [s] = await tx
      .insert(sessions)
      .values({
        ownerId,
        title: input.title,
        status: input.status,
        videoUrl: input.videoUrl ?? null,
        videoPoster: input.videoPoster ?? null,
      })
      .returning();

    const inserted = await tx
      .insert(players)
      .values(input.players.map((p) => ({ ...p, sessionId: s!.id, photoUrl: p.photoUrl ?? null })))
      .returning();

    return serializeSession(s!, inserted, []);
  });
}

export type PatchResult = {
  broadcasts: WsServerMessage[];
};

export async function patchSession(
  db: Db,
  ownerId: string,
  sessionId: string,
  input: PatchSessionInput,
): Promise<PatchResult | null | { error: string; status: 422 }> {
  return withPrincipal(db, ownerId, async (tx) => {
    const [s] = await tx.select().from(sessions).where(eq(sessions.id, sessionId));
    if (!s) return null;

    const scoreBounds = scoreBoundsForTitle(s.title);
    const broadcasts: WsServerMessage[] = [];

    if (input.status && input.status !== s.status) {
      await tx
        .update(sessions)
        .set({ status: input.status, updatedAt: new Date() })
        .where(eq(sessions.id, sessionId));
      broadcasts.push({ type: 'status', status: input.status });
    }

    for (const change of input.scores ?? []) {
      if (change.set !== undefined) {
        const [p] = await tx
          .select()
          .from(players)
          .where(and(eq(players.id, change.playerId), eq(players.sessionId, sessionId)));
        if (!p) continue;

        const result = applyScoreChange(p.score, change, scoreBounds);
        if (!result.ok) return { error: result.error, status: 422 as const };
        if (result.delta === 0) continue;

        await tx.update(players).set({ score: result.next }).where(eq(players.id, p.id));
        await tx.insert(scoreEvents).values({
          playerId: p.id,
          delta: result.delta,
          newScore: result.next,
        });
        broadcasts.push({
          type: 'score',
          playerId: p.id,
          newScore: result.next,
          delta: result.delta,
        });
        continue;
      }

      const delta = change.delta ?? 0;
      if (delta === 0) continue;

      const [updated] = await tx
        .update(players)
        .set({ score: sql`${players.score} + ${delta}` })
        .where(
          and(
            eq(players.id, change.playerId),
            eq(players.sessionId, sessionId),
            sql`${players.score} + ${delta} >= ${scoreBounds.min}`,
            sql`${players.score} + ${delta} <= ${scoreBounds.max}`,
          ),
        )
        .returning({ id: players.id, score: players.score });

      if (!updated) {
        const [p] = await tx
          .select()
          .from(players)
          .where(and(eq(players.id, change.playerId), eq(players.sessionId, sessionId)));
        if (!p) continue;

        const result = applyScoreChange(p.score, change, scoreBounds);
        if (!result.ok) return { error: result.error, status: 422 as const };
        continue;
      }

      await tx.insert(scoreEvents).values({
        playerId: updated.id,
        delta,
        newScore: updated.score,
      });
      broadcasts.push({
        type: 'score',
        playerId: updated.id,
        newScore: updated.score,
        delta,
      });
    }

    for (const photo of input.playerPhotos ?? []) {
      await tx
        .update(players)
        .set({ photoUrl: photo.photoUrl })
        .where(and(eq(players.id, photo.playerId), eq(players.sessionId, sessionId)));
    }

    const mediaPatch: Partial<typeof sessions.$inferInsert> = {};
    if (input.videoUrl !== undefined) mediaPatch.videoUrl = input.videoUrl;
    if (input.videoPoster !== undefined) mediaPatch.videoPoster = input.videoPoster;
    if (input.hlsUrl !== undefined) mediaPatch.hlsUrl = input.hlsUrl;

    const hasMediaPatch = Object.keys(mediaPatch).length > 0;
    if (hasMediaPatch) {
      await tx
        .update(sessions)
        .set({ ...mediaPatch, updatedAt: new Date() })
        .where(eq(sessions.id, sessionId));
    }

    if (input.scores?.length || input.status || input.playerPhotos?.length || hasMediaPatch) {
      await tx.update(sessions).set({ updatedAt: new Date() }).where(eq(sessions.id, sessionId));
    }

    return { broadcasts };
  });
}

export async function notifySessionRoom(
  stub: { fetch(input: RequestInfo, init?: RequestInit): Promise<Response> },
  messages: WsServerMessage[],
): Promise<void> {
  for (const message of messages) {
    await stub.fetch('https://session-room/broadcast', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(message),
    });
  }
}
