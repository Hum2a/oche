import { describe, expect, it } from 'vitest';
import { applyScoreChange, SCORE_MAX, SCORE_MIN } from '../lib/scores.js';

describe('applyScoreChange', () => {
  it('applies a positive delta', () => {
    expect(applyScoreChange(40, { delta: 20 })).toEqual({ ok: true, next: 60, delta: 20 });
  });

  it('rejects scores below minimum', () => {
    const r = applyScoreChange(5, { delta: -10 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(String(SCORE_MIN));
  });

  it('rejects scores above maximum', () => {
    const r = applyScoreChange(SCORE_MAX, { delta: 1 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(String(SCORE_MAX));
  });

  it('honours absolute set', () => {
    expect(applyScoreChange(40, { set: 100 })).toEqual({ ok: true, next: 100, delta: 60 });
  });
});
