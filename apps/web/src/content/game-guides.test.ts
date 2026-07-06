import { describe, expect, it } from 'vitest';
import { GAME_OPTIONS, resolveGameId, startingScoreForGame, type GameId } from './game-guides.js';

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
