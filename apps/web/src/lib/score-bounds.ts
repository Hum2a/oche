import { applyScoreChange, type ScoreBounds } from '@oche/shared';
export type { ScoreBounds } from '@oche/shared';
export { scoreBoundsForTitle } from '@oche/shared';

export function boundedDelta(
  current: number,
  delta: number,
  bounds: ScoreBounds,
): { ok: true; next: number; delta: number } | { ok: false } {
  const result = applyScoreChange(current, { delta }, bounds);
  if (!result.ok || result.delta === 0) return { ok: false };
  return result;
}

export function parseScoreInput(
  raw: string,
  bounds: ScoreBounds,
): { ok: true; value: number } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'Enter a score' };
  const value = Number(trimmed);
  if (!Number.isInteger(value)) return { ok: false, error: 'Enter a whole number' };
  if (value < bounds.min || value > bounds.max) {
    return { ok: false, error: `Score must be ${bounds.min}–${bounds.max}` };
  }
  return { ok: true, value };
}
