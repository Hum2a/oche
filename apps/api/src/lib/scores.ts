/** Score bounds for PATCH updates (501-style cumulative scoring). */
export const SCORE_MIN = 0;
export const SCORE_MAX = 999;

export function applyScoreChange(
  current: number,
  change: { delta?: number; set?: number },
): { ok: true; next: number; delta: number } | { ok: false; error: string } {
  const next = change.set ?? current + (change.delta ?? 0);
  if (!Number.isInteger(next)) return { ok: false, error: 'Score must be an integer' };
  if (next < SCORE_MIN || next > SCORE_MAX) {
    return { ok: false, error: `Score must be between ${SCORE_MIN} and ${SCORE_MAX}` };
  }
  return { ok: true, next, delta: next - current };
}
