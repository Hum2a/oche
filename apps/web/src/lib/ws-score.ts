/** Ignore WS score echoes while local edits are syncing, or when they would revert progress. */
export function shouldApplyWsScoreUpdate(
  currentScore: number,
  newScore: number,
  delta: number,
  hasPendingLocalSync = false,
): boolean {
  if (hasPendingLocalSync) return false;
  if (currentScore === newScore) return false;
  if (delta > 0 && newScore < currentScore) return false;
  if (delta < 0 && newScore > currentScore) return false;
  return true;
}
