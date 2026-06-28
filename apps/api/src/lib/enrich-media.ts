import type { Player, Session, SessionSummary } from '@oche/shared';
import type { Env } from '../env.js';
import { resolveMediaRef } from './signed-url.js';

/** Turn stored R2 keys (or legacy URLs) into signed fetch URLs for the client. */
export async function enrichSession(origin: string, env: Env, session: Session): Promise<Session> {
  const players = await Promise.all(
    session.players.map(async (p) => ({
      ...p,
      photoUrl: await resolveMediaRef(origin, env, p.photoUrl ?? null),
    })),
  );

  return {
    ...session,
    videoUrl: await resolveMediaRef(origin, env, session.videoUrl ?? null),
    videoPoster: await resolveMediaRef(origin, env, session.videoPoster ?? null),
    hlsUrl: await resolveMediaRef(origin, env, session.hlsUrl ?? null),
    players,
  };
}

export async function enrichSummary(
  origin: string,
  env: Env,
  summary: SessionSummary,
): Promise<SessionSummary> {
  return {
    ...summary,
    videoPoster: await resolveMediaRef(origin, env, summary.videoPoster ?? null),
  };
}

export async function enrichPlayer(origin: string, env: Env, player: Player): Promise<Player> {
  return {
    ...player,
    photoUrl: await resolveMediaRef(origin, env, player.photoUrl ?? null),
  };
}
