import { describe, expect, it } from 'vitest';
import { venueSwitchTargetPath } from './venue-switch';

describe('venueSwitchTargetPath', () => {
  it('leaves list routes unchanged', () => {
    expect(venueSwitchTargetPath('/', '')).toBeNull();
    expect(venueSwitchTargetPath('/history', '')).toBeNull();
  });

  it('exits session detail when switching venues', () => {
    expect(venueSwitchTargetPath('/history/abc-123', '')).toBe('/history');
  });

  it('clears deep-linked live session params', () => {
    expect(venueSwitchTargetPath('/', '?session=abc')).toBe('/');
  });

  it('returns to live from the new-session flow', () => {
    expect(venueSwitchTargetPath('/sessions/new', '')).toBe('/');
  });
});
