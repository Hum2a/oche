import { describe, expect, it } from 'vitest';
import { computeSessionAnalytics, formatMomentum } from './session-analytics';

const SESSION_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const P1 = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const P2 = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

const session = {
  id: SESSION_ID,
  status: 'active' as const,
  title: 'Sunday Night 501',
  videoUrl: null,
  videoPoster: null,
  hlsUrl: null,
  createdAt: '2026-06-01T12:00:00.000Z',
  updatedAt: '2026-06-01T12:00:00.000Z',
  players: [
    { id: P1, name: 'Humza', score: 40, photoUrl: null, position: 0 },
    { id: P2, name: 'Ali', score: 120, photoUrl: null, position: 1 },
  ],
  scoreEvents: [
    {
      id: '1',
      playerId: P1,
      delta: -60,
      newScore: 441,
      createdAt: '2026-06-01T12:05:00.000Z',
    },
    {
      id: '2',
      playerId: P1,
      delta: -401,
      newScore: 40,
      createdAt: '2026-06-01T12:10:00.000Z',
    },
    {
      id: '3',
      playerId: P2,
      delta: -45,
      newScore: 456,
      createdAt: '2026-06-01T12:12:00.000Z',
    },
  ],
};

describe('session-analytics', () => {
  it('computes visit stats and remarks for live mode', () => {
    const a = computeSessionAnalytics(session, '501', 'live', Date.parse('2026-06-01T12:30:00.000Z'));
    expect(a.totalVisits).toBe(3);
    expect(a.players.find((p) => p.playerId === P1)?.visits).toBe(2);
    expect(a.biggestVisit?.points).toBe(401);
    expect(a.remark.length).toBeGreaterThan(10);
    expect(a.charts.visitBars).toHaveLength(3);
    expect(a.charts.scoreRace.find((s) => s.playerId === P1)?.points).toHaveLength(3);
  });

  it('picks a winner in final mode for 501', () => {
    const a = computeSessionAnalytics(session, '501', 'final');
    expect(a.winnerName).toBe('Humza');
    expect(a.mode).toBe('final');
  });

  it('formats momentum labels', () => {
    expect(formatMomentum('heating')).toBe('Heating up');
  });
});
