import { describe, expect, it } from 'vitest';
import { shouldApplyWsScoreUpdate } from './ws-score';

describe('shouldApplyWsScoreUpdate', () => {
  it('applies forward progress', () => {
    expect(shouldApplyWsScoreUpdate(41, 42, 1)).toBe(true);
    expect(shouldApplyWsScoreUpdate(42, 41, -1)).toBe(true);
  });

  it('ignores duplicate scores', () => {
    expect(shouldApplyWsScoreUpdate(42, 42, 1)).toBe(false);
  });

  it('ignores stale echoes that would revert optimistic bumps', () => {
    expect(shouldApplyWsScoreUpdate(43, 41, 1)).toBe(false);
    expect(shouldApplyWsScoreUpdate(38, 40, -1)).toBe(false);
  });

  it('ignores all WS updates while local sync is pending', () => {
    expect(shouldApplyWsScoreUpdate(43, 45, 2, true)).toBe(false);
  });
});
