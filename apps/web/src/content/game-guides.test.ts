import { describe, expect, it } from 'vitest';
import { resolveGameId } from './game-guides.js';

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
