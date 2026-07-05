import { describe, expect, it } from 'vitest';
import { parseScoreInput, SCORE_MAX, SCORE_MIN } from './score-bounds';

describe('parseScoreInput', () => {
  it('accepts valid integers in range', () => {
    expect(parseScoreInput('0')).toEqual({ ok: true, value: SCORE_MIN });
    expect(parseScoreInput('180')).toEqual({ ok: true, value: 180 });
    expect(parseScoreInput(String(SCORE_MAX))).toEqual({ ok: true, value: SCORE_MAX });
  });

  it('rejects empty, fractional, and out-of-range values', () => {
    expect(parseScoreInput('').ok).toBe(false);
    expect(parseScoreInput('12.5').ok).toBe(false);
    expect(parseScoreInput(String(SCORE_MAX + 1)).ok).toBe(false);
    expect(parseScoreInput('-1').ok).toBe(false);
  });
});
