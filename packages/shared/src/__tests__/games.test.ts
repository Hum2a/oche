import { describe, expect, it } from 'vitest';
import {
  applyScoreChange,
  resolveGameId,
  scoreBoundsForGame,
  scoreBoundsForTitle,
  startingScoreForGame,
  type GameId,
} from '../games.js';

const TITLES: Record<GameId, string> = {
  '501': 'Friday Night 501',
  'around-the-clock': 'Birthday Bash - Around the Clock',
  cricket: 'League Night - Cricket',
  killer: 'Walk-in - Bullseye Bonanza',
  general: 'Office League - Quarterfinal',
};

describe('resolveGameId', () => {
  it('treats 301 titles as 501 legs', () => {
    expect(resolveGameId('Quick 301 leg')).toBe('501');
  });
});

describe('startingScoreForGame', () => {
  it('opens each mode at the guide default', () => {
    expect(startingScoreForGame('501', { title: TITLES['501'] })).toBe(501);
    expect(startingScoreForGame('501', { title: 'Quick 301 leg' })).toBe(301);
    expect(startingScoreForGame('around-the-clock', { title: TITLES['around-the-clock'] })).toBe(0);
    expect(startingScoreForGame('cricket', { title: TITLES.cricket })).toBe(0);
    expect(startingScoreForGame('killer', { title: TITLES.killer })).toBe(3);
    expect(startingScoreForGame('general', { title: TITLES.general })).toBe(0);
  });
});

describe('scoreBoundsForGame', () => {
  it('caps 501 legs at the opening score and zero checkout', () => {
    const bounds = scoreBoundsForGame('501', { title: 'Friday Night 501' });
    expect(bounds).toEqual({ min: 0, max: 501 });
    expect(applyScoreChange(501, { delta: 1 }, bounds).ok).toBe(false);
    expect(applyScoreChange(0, { delta: -1 }, bounds).ok).toBe(false);
    expect(applyScoreChange(120, { set: 501 }, bounds)).toEqual({ ok: true, next: 501, delta: 381 });
  });

  it('uses 301 as the 501 ceiling when the title says so', () => {
    const bounds = scoreBoundsForTitle('Quick 301 leg');
    expect(bounds).toEqual({ min: 0, max: 301 });
  });

  it('limits killer to three lives', () => {
    const bounds = scoreBoundsForGame('killer', { title: TITLES.killer });
    expect(bounds).toEqual({ min: 0, max: 3 });
    expect(applyScoreChange(3, { delta: 1 }, bounds).ok).toBe(false);
  });

  it('limits around the clock to 21 segments cleared', () => {
    const bounds = scoreBoundsForGame('around-the-clock', { title: TITLES['around-the-clock'] });
    expect(bounds).toEqual({ min: 0, max: 21 });
    expect(applyScoreChange(21, { delta: 1 }, bounds).ok).toBe(false);
  });

  it('allows cumulative modes up to 999', () => {
    const bounds = scoreBoundsForGame('cricket', { title: TITLES.cricket });
    expect(bounds).toEqual({ min: 0, max: 999 });
    expect(applyScoreChange(998, { delta: 1 }, bounds)).toEqual({ ok: true, next: 999, delta: 1 });
  });
});
