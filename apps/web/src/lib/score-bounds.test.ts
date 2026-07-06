import { describe, expect, it } from 'vitest';
import { boundedDelta, parseScoreInput } from './score-bounds';

const bounds501 = { min: 0, max: 501 };

describe('parseScoreInput', () => {
  it('accepts valid integers in range', () => {
    expect(parseScoreInput('0', bounds501)).toEqual({ ok: true, value: 0 });
    expect(parseScoreInput('180', bounds501)).toEqual({ ok: true, value: 180 });
    expect(parseScoreInput('501', bounds501)).toEqual({ ok: true, value: 501 });
  });

  it('rejects empty, fractional, and out-of-range values', () => {
    expect(parseScoreInput('', bounds501).ok).toBe(false);
    expect(parseScoreInput('12.5', bounds501).ok).toBe(false);
    expect(parseScoreInput('502', bounds501).ok).toBe(false);
    expect(parseScoreInput('-1', bounds501).ok).toBe(false);
  });
});

describe('boundedDelta', () => {
  it('blocks moves outside game limits', () => {
    expect(boundedDelta(501, 1, bounds501).ok).toBe(false);
    expect(boundedDelta(0, -1, bounds501).ok).toBe(false);
    expect(boundedDelta(120, -60, bounds501)).toEqual({ ok: true, next: 60, delta: -60 });
  });
});
