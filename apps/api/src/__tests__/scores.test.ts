import { describe, expect, it } from 'vitest';
import { applyScoreChange } from '../lib/scores.js';

const bounds501 = { min: 0, max: 501 };

describe('applyScoreChange', () => {
  it('applies a positive delta within bounds', () => {
    expect(applyScoreChange(40, { delta: 20 }, bounds501)).toEqual({ ok: true, next: 60, delta: 20 });
  });

  it('rejects scores below minimum', () => {
    const r = applyScoreChange(5, { delta: -10 }, bounds501);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('0');
  });

  it('rejects scores above maximum', () => {
    const r = applyScoreChange(501, { delta: 1 }, bounds501);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('501');
  });

  it('honours absolute set', () => {
    expect(applyScoreChange(40, { set: 100 }, bounds501)).toEqual({ ok: true, next: 100, delta: 60 });
  });
});
