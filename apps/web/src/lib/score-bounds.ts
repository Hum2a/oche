/** Score bounds - keep in sync with apps/api/src/lib/scores.ts */
export const SCORE_MIN = 0;
export const SCORE_MAX = 999;

export function parseScoreInput(raw: string): { ok: true; value: number } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'Enter a score' };
  const value = Number(trimmed);
  if (!Number.isInteger(value)) return { ok: false, error: 'Enter a whole number' };
  if (value < SCORE_MIN || value > SCORE_MAX) {
    return { ok: false, error: `Score must be ${SCORE_MIN}–${SCORE_MAX}` };
  }
  return { ok: true, value };
}
