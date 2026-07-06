import { describe, expect, it } from 'vitest';
import { resolveGameId, startingScoreForGame } from './game-guides.js';

describe('startingScoreForGame', () => {
  it('starts 501 legs at 501 (or 301 when titled)', () => {
    expect(startingScoreForGame('501', 'Friday Night 501')).toBe(501);
    expect(startingScoreForGame('501', 'Quick 301 leg')).toBe(301);
  });

  it('starts cumulative modes at zero', () => {
    expect(startingScoreForGame('around-the-clock', 'Birthday Bash')).toBe(0);
    expect(startingScoreForGame('cricket', 'League Night')).toBe(0);
  });
});

describe('resolveGameId', () => {
  it('detects 501 from title', () => {
    expect(resolveGameId('Friday Night 501 - Lane 3')).toBe('501');
  });
  it('detects around the clock', () => {
    expect(resolveGameId('Birthday Bash - Around the Clock')).toBe('around-the-clock');
  });
  it('detects killer / bonanza', () => {
    expect(resolveGameId('Walk-in - Bullseye Bonanza')).toBe('killer');
  });
  it('falls back to general', () => {
    expect(resolveGameId('Office League - Quarterfinal')).toBe('general');
  });
});
