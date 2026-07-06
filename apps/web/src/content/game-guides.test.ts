import { describe, expect, it } from 'vitest';
import {
  GAME_OPTIONS,
  resolveGameId,
  scoreBoundsForGame,
  startingScoreForGame,
  type GameId,
} from './game-guides.js';

const SAMPLE_TITLES: Record<GameId, string> = {
  '501': 'Friday Night 501',
  'around-the-clock': 'Birthday Bash - Around the Clock',
  cricket: 'League Night - Cricket',
  killer: 'Walk-in - Bullseye Bonanza',
  general: 'Office League - Quarterfinal',
};

describe('startingScoreForGame', () => {
  it('opens every game mode with the score the guide describes', () => {
    const expected: Record<GameId, number> = {
      '501': 501,
      'around-the-clock': 0,
      cricket: 0,
      killer: 3,
      general: 0,
    };

    for (const { id } of GAME_OPTIONS) {
      expect(startingScoreForGame(id, SAMPLE_TITLES[id])).toBe(expected[id]);
    }
  });

  it('starts 501 legs at 301 when the title says so', () => {
    expect(startingScoreForGame('501', 'Quick 301 leg')).toBe(301);
    expect(startingScoreForGame('501', 'Friday Night 501')).toBe(501);
  });
});

describe('scoreBoundsForGame', () => {
  it('matches opening semantics for each mode', () => {
    const expected: Record<GameId, { min: number; max: number }> = {
      '501': { min: 0, max: 501 },
      'around-the-clock': { min: 0, max: 21 },
      cricket: { min: 0, max: 999 },
      killer: { min: 0, max: 3 },
      general: { min: 0, max: 999 },
    };

    for (const { id } of GAME_OPTIONS) {
      expect(scoreBoundsForGame(id, { title: SAMPLE_TITLES[id] })).toEqual(expected[id]);
    }
  });
});

describe('resolveGameId', () => {
  it('detects 501 from title', () => {
    expect(resolveGameId('Friday Night 501 - Lane 3')).toBe('501');
  });
  it('detects 301 legs as 501', () => {
    expect(resolveGameId('301 - Quick leg')).toBe('501');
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
