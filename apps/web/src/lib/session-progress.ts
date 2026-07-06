import type { GameId } from '@/content/game-guides';
import { startingScoreForGame } from '@/content/game-guides';
import type { Player, ScoreEvent, Session } from '@oche/shared';

const CHECKOUT_ZONE = 170;

export function get501StartScore(title: string): number {
  return startingScoreForGame('501', title);
}

export type PlayerProgress = {
  playerId: string;
  score: number;
  cleared: number | null;
  progressPct: number | null;
  visits: number;
  lastVisit: number | null;
  inCheckout: boolean;
  isLeader: boolean;
};

export type RecentActivity = {
  playerId: string;
  playerName: string;
  label: string;
  at: string;
};

export type SessionProgress = {
  gameId: GameId;
  startScore: number | null;
  playingMs: number;
  totalVisits: number;
  leaderId: string | null;
  checkoutZoneCount: number;
  recent: RecentActivity[];
  players: PlayerProgress[];
};

function playerEvents(events: ScoreEvent[], playerId: string): ScoreEvent[] {
  return events.filter((e) => e.playerId === playerId);
}

export function lastVisitScore(events: ScoreEvent[], playerId: string): number | null {
  const sorted = [...playerEvents(events, playerId)].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  for (const event of sorted) {
    if (event.delta === 0) continue;
    return Math.abs(event.delta);
  }
  return null;
}

export function visitCount(events: ScoreEvent[], playerId: string): number {
  return playerEvents(events, playerId).filter((e) => e.delta !== 0).length;
}

function formatVisitLabel(gameId: GameId, delta: number, newScore: number): string {
  const points = Math.abs(delta);
  if (gameId === '501') {
    return delta < 0 ? `scored ${points} · ${newScore} left` : `adjusted to ${newScore} left`;
  }
  return delta > 0 ? `+${points} → ${newScore}` : `${points} → ${newScore}`;
}

export function computeSessionProgress(session: Session, gameId: GameId, now = Date.now()): SessionProgress {
  const events = session.scoreEvents ?? [];
  const startScore = gameId === '501' ? get501StartScore(session.title) : null;

  const playerStats = session.players.map((player) => {
    const visits = visitCount(events, player.id);
    const lastVisit = lastVisitScore(events, player.id);

    if (startScore != null) {
      const cleared = Math.max(0, startScore - player.score);
      const progressPct = Math.min(100, Math.round((cleared / startScore) * 100));
      return {
        playerId: player.id,
        score: player.score,
        cleared,
        progressPct,
        visits,
        lastVisit,
        inCheckout: player.score <= CHECKOUT_ZONE,
        isLeader: false,
      };
    }

    return {
      playerId: player.id,
      score: player.score,
      cleared: null,
      progressPct: null,
      visits,
      lastVisit,
      inCheckout: false,
      isLeader: false,
    };
  });

  const leaderId = pickLeader(session.players, playerStats, gameId);
  for (const stat of playerStats) {
    stat.isLeader = stat.playerId === leaderId;
  }

  const recent = [...events]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)
    .map((event) => {
      const player = session.players.find((p) => p.id === event.playerId);
      return {
        playerId: event.playerId,
        playerName: player?.name ?? 'Player',
        label: formatVisitLabel(gameId, event.delta, event.newScore),
        at: event.createdAt,
      };
    });

  return {
    gameId,
    startScore,
    playingMs: Math.max(0, now - new Date(session.createdAt).getTime()),
    totalVisits: events.filter((e) => e.delta !== 0).length,
    leaderId,
    checkoutZoneCount: playerStats.filter((p) => p.inCheckout).length,
    recent,
    players: playerStats,
  };
}

function pickLeader(players: Player[], stats: PlayerProgress[], gameId: GameId): string | null {
  if (!players.length) return null;
  if (gameId === '501') {
    const best = [...stats].sort((a, b) => a.score - b.score)[0];
    return best?.playerId ?? null;
  }
  const best = [...stats].sort((a, b) => b.score - a.score)[0];
  return best?.playerId ?? null;
}

export function formatPlayingTime(ms: number): string {
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return 'Just started';
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
}

export function playerProgressFor(progress: SessionProgress, playerId: string): PlayerProgress | undefined {
  return progress.players.find((p) => p.playerId === playerId);
}
