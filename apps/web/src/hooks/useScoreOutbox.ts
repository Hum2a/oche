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
  const inFlightWorkRef = useRef<Map<string, Promise<void>>>(new Map());
  const setPendingRef = useRef<Set<string>>(new Set());
  const timerRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const burstAtRef = useRef<Map<string, number>>(new Map());

  const getPendingDelta = useCallback((playerId: string) => {
    return (outboxRef.current.get(playerId) ?? 0) + (inFlightRef.current.get(playerId) ?? 0);
  }, []);

  const hasPendingSync = useCallback(
    (playerId: string) => getPendingDelta(playerId) !== 0 || setPendingRef.current.has(playerId),
    [getPendingDelta],
  );

  const cancelOutbox = useCallback((playerId: string) => {
    const existing = timerRef.current.get(playerId);
    if (existing) clearTimeout(existing);
    timerRef.current.delete(playerId);
    burstAtRef.current.delete(playerId);
    outboxRef.current.delete(playerId);
  }, []);

  const waitForInFlight = useCallback(async (playerId: string) => {
    await inFlightWorkRef.current.get(playerId);
  }, []);

  const flush = useCallback(
    async (playerId: string) => {
      timerRef.current.delete(playerId);
      burstAtRef.current.delete(playerId);

      const delta = outboxRef.current.get(playerId) ?? 0;
      if (delta === 0) return;

      outboxRef.current.delete(playerId);
      inFlightRef.current.set(playerId, (inFlightRef.current.get(playerId) ?? 0) + delta);

      const work = (async () => {
        try {
          await api.patchScores(sessionId, [{ playerId, delta }]);
        } catch {
          outboxRef.current.set(playerId, (outboxRef.current.get(playerId) ?? 0) + delta);
          onSyncError();
        } finally {
          inFlightRef.current.set(playerId, (inFlightRef.current.get(playerId) ?? 0) - delta);
          if (inFlightRef.current.get(playerId) === 0) inFlightRef.current.delete(playerId);
        }
      })();

      inFlightWorkRef.current.set(playerId, work);
      try {
        await work;
      } finally {
        inFlightWorkRef.current.delete(playerId);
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
    const playerIds = new Set([
      ...outboxRef.current.keys(),
      ...inFlightWorkRef.current.keys(),
      ...setPendingRef.current,
    ]);
    await Promise.all([...playerIds].map((playerId) => flush(playerId)));
    await Promise.all([...inFlightWorkRef.current.values()]);
  }, [flush]);

  const setAbsolute = useCallback(
    async (playerId: string, score: number) => {
      cancelOutbox(playerId);
      await waitForInFlight(playerId);

      setPendingRef.current.add(playerId);
      try {
        await api.patchScores(sessionId, [{ playerId, set: score }]);
      } catch {
        onSyncError();
        throw new Error('Score sync failed');
      } finally {
        setPendingRef.current.delete(playerId);
      }
    },
    [cancelOutbox, onSyncError, sessionId, waitForInFlight],
  );

  useEffect(() => {
    const timers = timerRef.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  return { enqueue, flushAll, setAbsolute, getPendingDelta, hasPendingSync };
}
