import { describe, expect, it } from 'vitest';

/** Pure helper mirroring the PATCH score maths (kept testable, no DB). */
function applyScore(current: number, change: { delta?: number; set?: number }) {
  const next = change.set ?? current + (change.delta ?? 0);
  return { next, delta: next - current };
}

describe('applyScore', () => {
  it('applies a positive delta', () =>
    expect(applyScore(40, { delta: 20 })).toEqual({ next: 60, delta: 20 }));
  it('applies a negative delta', () =>
    expect(applyScore(60, { delta: -25 })).toEqual({ next: 35, delta: -25 }));
  it('honours an absolute set and computes the delta', () =>
    expect(applyScore(40, { set: 100 })).toEqual({ next: 100, delta: 60 }));
  it('treats a missing delta as zero', () => expect(applyScore(40, {})).toEqual({ next: 40, delta: 0 }));
});
