import { describe, expect, it } from 'vitest';
import { canUndo, getLastScoringEvent, getUndoTarget } from './score-undo';
import type { Session } from '@oche/shared';

const SESSION_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const P1 = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

const baseSession: Session = {
  id: SESSION_ID,
  status: 'active',
  title: 'Test',
  videoUrl: null,
  videoPoster: null,
  hlsUrl: null,
  createdAt: '2026-06-01T12:00:00.000Z',
  updatedAt: '2026-06-01T12:00:00.000Z',
  players: [{ id: P1, name: 'Alice', score: 441, photoUrl: null, position: 0 }],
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
      delta: -40,
      newScore: 401,
      createdAt: '2026-06-01T12:10:00.000Z',
    },
  ],
};

describe('score-undo', () => {
  it('picks the newest scoring event', () => {
    const last = getLastScoringEvent(baseSession.scoreEvents);
    expect(last?.id).toBe('2');
    expect(last?.delta).toBe(-40);
  });

  it('returns inverse delta for undo', () => {
    const target = getUndoTarget(baseSession);
    expect(target).toEqual({ playerId: P1, inverseDelta: 40 });
  });

  it('blocks undo when session completed or sync pending', () => {
    expect(canUndo(baseSession, false)).toBe(true);
    expect(canUndo(baseSession, true)).toBe(false);
    expect(canUndo({ ...baseSession, status: 'completed' }, false)).toBe(false);
  });
});
