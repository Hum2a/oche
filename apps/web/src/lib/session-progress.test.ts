import { describe, expect, it } from 'vitest';
import { computeSessionProgress, formatPlayingTime, get501StartScore } from './session-progress';

const SESSION_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const P1 = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const P2 = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

const baseSession = {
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
      id: '11111111-1111-1111-1111-111111111111',
      playerId: P1,
      delta: -60,
      newScore: 441,
      createdAt: '2026-06-01T12:05:00.000Z',
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      playerId: P1,
      delta: -401,
      newScore: 40,
      createdAt: '2026-06-01T12:10:00.000Z',
    },
  ],
};

describe('session-progress', () => {
  it('detects 301 start score from title', () => {
    expect(get501StartScore('Quick 301 leg')).toBe(301);
    expect(get501StartScore('Sunday Night 501')).toBe(501);
  });

  it('computes 501 checkout progress and leader', () => {
    const progress = computeSessionProgress(baseSession, '501', Date.parse('2026-06-01T12:30:00.000Z'));
    expect(progress.leaderId).toBe(P1);
    expect(progress.players.find((p) => p.playerId === P1)?.progressPct).toBe(92);
    expect(progress.players.find((p) => p.playerId === P1)?.inCheckout).toBe(true);
    expect(progress.checkoutZoneCount).toBe(2);
    expect(progress.recent[0]?.label).toContain('40 left');
  });

  it('formats playing time', () => {
    expect(formatPlayingTime(30_000)).toBe('Just started');
    expect(formatPlayingTime(30 * 60_000)).toBe('30 min');
  });

  it('picks killer leader by most lives left', () => {
    const killerSession = {
      ...baseSession,
      title: 'Walk-in - Bullseye Bonanza',
      players: [
        { id: P1, name: 'Leo', score: 0, photoUrl: null, position: 0 },
        { id: P2, name: 'Mia', score: 1, photoUrl: null, position: 1 },
      ],
      scoreEvents: [],
    };
    const progress = computeSessionProgress(killerSession, 'killer');
    expect(progress.leaderId).toBe(P2);
    expect(progress.checkoutZoneCount).toBe(0);
  });
});
