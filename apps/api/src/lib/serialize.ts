import type { Player, ScoreEvent, Session, SessionSummary } from '@oche/shared';

type SessionRow = {
  id: string;
  status: 'active' | 'completed';
  title: string;
  videoUrl: string | null;
  videoPoster: string | null;
  hlsUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type PlayerRow = {
  id: string;
  name: string;
  score: number;
  photoUrl: string | null;
  position: number;
};

type ScoreEventRow = {
  id: string;
  playerId: string;
  delta: number;
  newScore: number;
  createdAt: Date;
};

function toIso(d: Date): string {
  return d.toISOString();
}

export function serializePlayer(p: PlayerRow): Player {
  return {
    id: p.id,
    name: p.name,
    score: p.score,
    photoUrl: p.photoUrl ?? undefined,
    position: p.position,
  };
}

export function serializeScoreEvent(e: ScoreEventRow): ScoreEvent {
  return {
    id: e.id,
    playerId: e.playerId,
    delta: e.delta,
    newScore: e.newScore,
    createdAt: toIso(e.createdAt),
  };
}

export function serializeSession(
  s: SessionRow,
  players: PlayerRow[],
  scoreEvents: ScoreEventRow[] = [],
): Session {
  return {
    id: s.id,
    status: s.status,
    title: s.title,
    videoUrl: s.videoUrl ?? undefined,
    videoPoster: s.videoPoster ?? undefined,
    hlsUrl: s.hlsUrl ?? undefined,
    players: players.map(serializePlayer),
    scoreEvents: scoreEvents.map(serializeScoreEvent),
    createdAt: toIso(s.createdAt),
    updatedAt: toIso(s.updatedAt),
  };
}

export function serializeSessionSummary(s: SessionRow, playerCount: number): SessionSummary {
  return {
    id: s.id,
    status: s.status,
    title: s.title,
    videoPoster: s.videoPoster ?? undefined,
    createdAt: toIso(s.createdAt),
    playerCount,
  };
}
