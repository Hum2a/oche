export type { ScoreBounds } from '@oche/shared';
export { applyScoreChange, scoreBoundsForTitle } from '@oche/shared';

/** @deprecated Use scoreBoundsForTitle(session.title) for per-game limits. */
export const SCORE_MIN = 0;
/** @deprecated Use scoreBoundsForTitle(session.title) for per-game limits. */
export const SCORE_MAX = 999;
