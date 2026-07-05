import { renderHook, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useScoreOutbox } from './useScoreOutbox';

const patchScores = vi.fn().mockResolvedValue({ ok: true });

vi.mock('@/lib/api', () => ({
  api: {
    patchScores: (...args: unknown[]) => patchScores(...args),
  },
}));

const SESSION_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const PLAYER_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

describe('useScoreOutbox', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    patchScores.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debounces rapid bumps into one PATCH with net delta', async () => {
    const onSyncError = vi.fn();
    const { result } = renderHook(() =>
      useScoreOutbox({ sessionId: SESSION_ID, onSyncError }),
    );

    act(() => {
      result.current.enqueue(PLAYER_ID, 1);
      result.current.enqueue(PLAYER_ID, 1);
      result.current.enqueue(PLAYER_ID, 1);
    });

    expect(patchScores).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(400);
    });

    expect(patchScores).toHaveBeenCalledTimes(1);
    expect(patchScores).toHaveBeenCalledWith(SESSION_ID, [{ playerId: PLAYER_ID, delta: 3 }]);
    expect(onSyncError).not.toHaveBeenCalled();
  });

  it('flushes early when max wait elapses during sustained clicking', async () => {
    const { result } = renderHook(() =>
      useScoreOutbox({ sessionId: SESSION_ID, onSyncError: vi.fn() }),
    );

    act(() => result.current.enqueue(PLAYER_ID, 1));
    await act(async () => {
      vi.advanceTimersByTime(800);
    });
    act(() => result.current.enqueue(PLAYER_ID, 1));
    await act(async () => {
      vi.advanceTimersByTime(400);
    });

    expect(patchScores).toHaveBeenCalledTimes(2);
    expect(patchScores).toHaveBeenNthCalledWith(1, SESSION_ID, [{ playerId: PLAYER_ID, delta: 1 }]);
    expect(patchScores).toHaveBeenNthCalledWith(2, SESSION_ID, [{ playerId: PLAYER_ID, delta: 1 }]);
  });

  it('overwrites with an absolute set after clearing the outbox', async () => {
    const onSyncError = vi.fn();
    const { result } = renderHook(() =>
      useScoreOutbox({ sessionId: SESSION_ID, onSyncError }),
    );

    act(() => result.current.enqueue(PLAYER_ID, 1));
    await act(async () => {
      await result.current.setAbsolute(PLAYER_ID, 180);
    });

    expect(patchScores).toHaveBeenCalledTimes(1);
    expect(patchScores).toHaveBeenCalledWith(SESSION_ID, [{ playerId: PLAYER_ID, set: 180 }]);
    expect(onSyncError).not.toHaveBeenCalled();
  });
});
