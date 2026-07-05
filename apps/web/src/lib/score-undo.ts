import type { ScoreEvent, Session } from '@oche/shared';

export type UndoTarget = {
  playerId: string;
  inverseDelta: number;
};

/** Last scoring visit (delta !== 0), newest first. */
export function getLastScoringEvent(events: ScoreEvent[] | undefined): ScoreEvent | null {
  const scored = (events ?? []).filter((e) => e.delta !== 0);
  if (!scored.length) return null;
  return [...scored].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0]!;
}

export function getUndoTarget(session: Session): UndoTarget | null {
  const last = getLastScoringEvent(session.scoreEvents);
  if (!last) return null;
  return { playerId: last.playerId, inverseDelta: -last.delta };
}

export function canUndo(session: Session, hasAnyPendingSync: boolean): boolean {
  if (hasAnyPendingSync) return false;
  if (session.status === 'completed') return false;
  return getLastScoringEvent(session.scoreEvents) != null;
}
