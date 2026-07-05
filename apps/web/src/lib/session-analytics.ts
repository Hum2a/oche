import type { GameId } from '@/content/game-guides';
import type { Player, ScoreEvent, Session } from '@oche/shared';
import { type LineSeries, type PieSlice, type VisitBar, playerColor } from '@/lib/analytics-charts';
import { get501StartScore } from '@/lib/session-progress';

export type PlayerAnalytics = {
  playerId: string;
  name: string;
  visits: number;
  avgVisit: number | null;
  bestVisit: number | null;
  totalScored: number;
  visitSharePct: number;
  trend: 'hot' | 'steady' | 'quiet';
};

export type SessionCharts = {
  scoreRace: LineSeries[];
  visitBars: VisitBar[];
  visitShare: PieSlice[];
  scoreRaceLabel: string;
};

export type SessionAnalytics = {
  mode: 'live' | 'final';
  remark: string;
  subRemark: string;
  players: PlayerAnalytics[];
  totalVisits: number;
  avgVisitSize: number | null;
  biggestVisit: { playerName: string; points: number } | null;
  visitsPerMinute: number | null;
  momentum: 'heating' | 'steady' | 'cooling';
  winnerName: string | null;
  durationMs: number;
  charts: SessionCharts;
};

function visitPoints(gameId: GameId, delta: number): number {
  return Math.abs(delta);
}

function playerName(players: Player[], playerId: string): string {
  return players.find((p) => p.id === playerId)?.name ?? 'Player';
}

function avg(values: number[]): number | null {
  if (!values.length) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

function computeTrend(events: ScoreEvent[], playerId: string): 'hot' | 'steady' | 'quiet' {
  const sorted = events
    .filter((e) => e.playerId === playerId && e.delta !== 0)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  if (sorted.length === 0) return 'quiet';
  const recent = sorted.slice(0, 2);
  const older = sorted.slice(2, 5);
  if (!older.length) return recent.length >= 2 ? 'hot' : 'steady';
  const recentAvg = avg(recent.map((e) => Math.abs(e.delta))) ?? 0;
  const olderAvg = avg(older.map((e) => Math.abs(e.delta))) ?? 0;
  if (recentAvg > olderAvg * 1.15) return 'hot';
  if (recentAvg < olderAvg * 0.85) return 'quiet';
  return 'steady';
}

function computeMomentum(events: ScoreEvent[]): 'heating' | 'steady' | 'cooling' {
  const scored = [...events]
    .filter((e) => e.delta !== 0)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  if (scored.length < 4) return 'steady';
  const mid = Math.floor(scored.length / 2);
  const firstHalf = scored.slice(0, mid).map((e) => Math.abs(e.delta));
  const secondHalf = scored.slice(mid).map((e) => Math.abs(e.delta));
  const firstAvg = avg(firstHalf) ?? 0;
  const secondAvg = avg(secondHalf) ?? 0;
  if (secondAvg > firstAvg * 1.2) return 'heating';
  if (secondAvg < firstAvg * 0.8) return 'cooling';
  return 'steady';
}

function pickWinner(session: Session, gameId: GameId): string | null {
  if (!session.players.length) return null;
  if (gameId === '501') {
    const best = [...session.players].sort((a, b) => a.score - b.score)[0];
    return best?.name ?? null;
  }
  const best = [...session.players].sort((a, b) => b.score - a.score)[0];
  return best?.name ?? null;
}

function stableIndex(seed: string, count: number): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash + seed.charCodeAt(i) * (i + 1)) % 997;
  return count > 0 ? hash % count : 0;
}

function colorByPlayer(session: Session): Map<string, string> {
  const map = new Map<string, string>();
  session.players.forEach((p, i) => map.set(p.id, playerColor(i)));
  return map;
}

function buildCharts(session: Session, gameId: GameId, events: ScoreEvent[]): SessionCharts {
  const colors = colorByPlayer(session);
  const is501 = gameId === '501';
  const startScore = is501 ? get501StartScore(session.title) : 0;

  const scoreRace: LineSeries[] = session.players.map((player, i) => {
    const pe = events
      .filter((e) => e.playerId === player.id)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    const points: LineSeries['points'] = [{ visit: 0, value: is501 ? startScore : 0 }];
    for (let j = 0; j < pe.length; j++) {
      const event = pe[j]!;
      const prev = points[points.length - 1]!.value;
      points.push({
        visit: j + 1,
        value: is501 ? event.newScore : prev + visitPoints(gameId, event.delta),
      });
    }

    return {
      playerId: player.id,
      name: player.name,
      color: colors.get(player.id) ?? playerColor(i),
      points,
    };
  });

  const chronological = [...events].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  const visitBars: VisitBar[] = chronological.map((e, idx) => ({
    visit: idx + 1,
    playerId: e.playerId,
    playerName: playerName(session.players, e.playerId),
    points: visitPoints(gameId, e.delta),
    color: colors.get(e.playerId) ?? playerColor(0),
  }));

  const visitCounts = session.players.map((p) => ({
    playerId: p.id,
    name: p.name,
    value: events.filter((e) => e.playerId === p.id).length,
    color: colors.get(p.id) ?? playerColor(0),
  }));

  const totalVisits = visitCounts.reduce((s, v) => s + v.value, 0);
  const visitShare: PieSlice[] = visitCounts.map((v) => ({
    playerId: v.playerId,
    name: v.name,
    value: v.value,
    pct: totalVisits > 0 ? Math.round((v.value / totalVisits) * 100) : 0,
    color: v.color,
  }));

  return {
    scoreRace,
    visitBars,
    visitShare,
    scoreRaceLabel: is501 ? 'Remaining score' : 'Running total',
  };
}

function buildRemark(
  analytics: Omit<SessionAnalytics, 'remark' | 'subRemark'>,
  session: Session,
  gameId: GameId,
): { remark: string; subRemark: string } {
  const { mode, players, totalVisits, biggestVisit, momentum, winnerName, avgVisitSize } = analytics;
  const seed = `${session.id}-${mode}-${totalVisits}`;

  if (totalVisits === 0) {
    return {
      remark: 'The oche is quiet - chalk your fingers and call “game on”.',
      subRemark:
        mode === 'final'
          ? 'No visits logged this leg. Was it all banter?'
          : 'Analytics wake up once the scoring starts.',
    };
  }

  const hottest = [...players].sort((a, b) => b.visits - a.visits)[0];
  const remarks: string[] = [];

  if (mode === 'final' && winnerName) {
    remarks.push(
      `${winnerName} takes the leg - the pub owes them a pint.`,
      `${winnerName} on top. Someone start the “one more game” negotiations.`,
      `Leg to ${winnerName}. The board has spoken.`,
    );
  }

  if (biggestVisit && biggestVisit.points >= 100) {
    remarks.push(
      `${biggestVisit.playerName} dropped a ${biggestVisit.points} - the crowd goes mild.`,
      `A ${biggestVisit.points} from ${biggestVisit.playerName}. Tungsten behaviour.`,
    );
  }

  if (hottest && hottest.visits >= 3) {
    remarks.push(
      `${hottest.name} has been on the oche ${hottest.visits} times - rent is due.`,
      `${hottest.name} is doing most of the legwork (${hottest.visits} visits).`,
    );
  }

  if (momentum === 'heating') {
    remarks.push(
      'The scoring is heating up - someone’s found the doubles.',
      'Momentum’s building. This leg’s getting spicy.',
    );
  } else if (momentum === 'cooling') {
    remarks.push(
      'Pace is slowing - nerves, pint break, or both.',
      'Cooling off now. Classic “just need double top” energy.',
    );
  }

  if (gameId === '501' && mode === 'live') {
    remarks.push(
      'Lower numbers win here - keep an eye on who’s closest to checkout.',
      '501 countdown: every visit counts down the drama.',
    );
  }

  if (avgVisitSize != null && avgVisitSize >= 60) {
    remarks.push(`Average visit sits around ${avgVisitSize} - tidy scoring.`);
  }

  if (!remarks.length) {
    remarks.push('Solid leg so far - nothing flashy, all business.', 'Numbers are ticking along nicely.');
  }

  const subRemarks = [
    `${totalVisits} visit${totalVisits === 1 ? '' : 's'} on the board.`,
    hottest
      ? `${hottest.name} leads activity with ${hottest.visits} visit${hottest.visits === 1 ? '' : 's'}.`
      : '',
    biggestVisit ? `Biggest throw: ${biggestVisit.points} (${biggestVisit.playerName}).` : '',
  ].filter(Boolean);

  return {
    remark: remarks[stableIndex(seed, remarks.length)]!,
    subRemark: subRemarks[stableIndex(`${seed}-sub`, subRemarks.length)] ?? '',
  };
}

export function computeSessionAnalytics(
  session: Session,
  gameId: GameId,
  mode: 'live' | 'final',
  now = Date.now(),
): SessionAnalytics {
  const events = (session.scoreEvents ?? []).filter((e) => e.delta !== 0);
  const durationMs = Math.max(0, now - new Date(session.createdAt).getTime());
  const minutes = durationMs / 60_000;

  const perPlayer = session.players.map((player) => {
    const pe = events.filter((e) => e.playerId === player.id);
    const points = pe.map((e) => visitPoints(gameId, e.delta));
    const totalScored = points.reduce((a, b) => a + b, 0);
    return {
      playerId: player.id,
      name: player.name,
      visits: pe.length,
      avgVisit: avg(points),
      bestVisit: points.length ? Math.max(...points) : null,
      totalScored,
      visitSharePct: 0,
      trend: computeTrend(events, player.id),
    };
  });

  const totalVisits = events.length;
  for (const p of perPlayer) {
    p.visitSharePct = totalVisits > 0 ? Math.round((p.visits / totalVisits) * 100) : 0;
  }

  const allPoints = events.map((e) => visitPoints(gameId, e.delta));
  let biggestVisit: SessionAnalytics['biggestVisit'] = null;
  if (events.length) {
    const best = [...events].sort((a, b) => visitPoints(gameId, b.delta) - visitPoints(gameId, a.delta))[0]!;
    biggestVisit = {
      playerName: playerName(session.players, best.playerId),
      points: visitPoints(gameId, best.delta),
    };
  }

  const base = {
    mode,
    players: perPlayer,
    totalVisits,
    avgVisitSize: avg(allPoints),
    biggestVisit,
    visitsPerMinute: minutes >= 0.5 ? Math.round((totalVisits / minutes) * 10) / 10 : null,
    momentum: computeMomentum(events),
    winnerName: mode === 'final' ? pickWinner(session, gameId) : null,
    durationMs,
    charts: buildCharts(session, gameId, events),
  };

  const { remark, subRemark } = buildRemark(base, session, gameId);

  return { ...base, remark, subRemark };
}

export function formatMomentum(momentum: SessionAnalytics['momentum']): string {
  if (momentum === 'heating') return 'Heating up';
  if (momentum === 'cooling') return 'Cooling down';
  return 'Steady pace';
}

export function formatTrend(trend: PlayerAnalytics['trend']): string {
  if (trend === 'hot') return 'On a run';
  if (trend === 'quiet') return 'Quiet leg';
  return 'Steady';
}
