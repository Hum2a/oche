import { useCallback, useEffect, useRef } from 'react';
import { api } from '@/lib/api';

const DEBOUNCE_MS = 400;
const MAX_WAIT_MS = 1_200;

type UseScoreOutboxOptions = {
  sessionId: string;
  onSyncError: () => void;
};

/** Debounced score PATCH queue — UI updates instantly; server sync batches in the background. */
export function useScoreOutbox({ sessionId, onSyncError }: UseScoreOutboxOptions) {
  const outboxRef = useRef<Map<string, number>>(new Map());
  const inFlightRef = useRef<Map<string, number>>(new Map());
  const timerRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const burstAtRef = useRef<Map<string, number>>(new Map());

  const getPendingDelta = useCallback((playerId: string) => {
    return (outboxRef.current.get(playerId) ?? 0) + (inFlightRef.current.get(playerId) ?? 0);
  }, []);

  const hasPendingSync = useCallback(
    (playerId: string) => getPendingDelta(playerId) !== 0,
    [getPendingDelta],
  );

  const flush = useCallback(
    async (playerId: string) => {
      timerRef.current.delete(playerId);
      burstAtRef.current.delete(playerId);

      const delta = outboxRef.current.get(playerId) ?? 0;
      if (delta === 0) return;

      outboxRef.current.delete(playerId);
      inFlightRef.current.set(playerId, (inFlightRef.current.get(playerId) ?? 0) + delta);

      try {
        await api.patchScores(sessionId, [{ playerId, delta }]);
      } catch {
        outboxRef.current.set(playerId, (outboxRef.current.get(playerId) ?? 0) + delta);
        onSyncError();
      } finally {
        inFlightRef.current.set(playerId, (inFlightRef.current.get(playerId) ?? 0) - delta);
        if (inFlightRef.current.get(playerId) === 0) inFlightRef.current.delete(playerId);
      }
    },
    [onSyncError, sessionId],
  );

  const scheduleFlush = useCallback(
    (playerId: string) => {
      const existing = timerRef.current.get(playerId);
      if (existing) clearTimeout(existing);

      if (!burstAtRef.current.has(playerId)) burstAtRef.current.set(playerId, Date.now());
      const elapsed = Date.now() - burstAtRef.current.get(playerId)!;
      const delay = elapsed >= MAX_WAIT_MS ? 0 : DEBOUNCE_MS;

      timerRef.current.set(
        playerId,
        setTimeout(() => void flush(playerId), delay),
      );
    },
    [flush],
  );

  const enqueue = useCallback(
    (playerId: string, delta: number) => {
      if (delta === 0) return;
      outboxRef.current.set(playerId, (outboxRef.current.get(playerId) ?? 0) + delta);
      scheduleFlush(playerId);
    },
    [scheduleFlush],
  );

  const flushAll = useCallback(async () => {
    for (const timer of timerRef.current.values()) clearTimeout(timer);
    timerRef.current.clear();
    burstAtRef.current.clear();
    await Promise.all([...outboxRef.current.keys()].map((playerId) => flush(playerId)));
  }, [flush]);

  useEffect(() => {
    const timers = timerRef.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  return { enqueue, flushAll, getPendingDelta, hasPendingSync };
}
