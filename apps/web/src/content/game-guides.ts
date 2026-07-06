/**
 * Playful “how to play” copy for venue game modes.
 * Single source of truth - update here when adding modes or changing rules.
 * Mirror index: docs/GAME-GUIDES.md · Cursor rule: .cursor/rules/32-game-guides.mdc
 */

export type GameId = '501' | 'around-the-clock' | 'cricket' | 'killer' | 'general';

export type GameGuide = {
  id: GameId;
  name: string;
  tagline: string;
  objective: string;
  steps: string[];
  /** How operators should use the Oche scoreboard for this mode. */
  scoringHint: string;
  venueTip: string;
};

export const GAME_GUIDES: Record<GameId, GameGuide> = {
  '501': {
    id: '501',
    name: '501',
    tagline: 'The classic countdown - straight to the oche line.',
    objective: 'Be the first to reach exactly zero, finishing on a double.',
    steps: [
      'Each player starts on 501 (or 301 for a quick leg).',
      'Take turns throwing three darts; subtract your total from your remaining score.',
      'You must finish on a double - the outer or inner ring counts.',
      'Bust if you go below zero or hit 1 remaining; your score stays as it was before that turn.',
      'First to double-out wins the leg. Best of three legs takes the match.',
    ],
    scoringHint:
      'Tap +/− to track what’s left on the board. Lower numbers = closer to checkout. When someone wins, hit End session.',
    venueTip: 'House rule: if it’s noisy, call “game on” before the first dart - we’ve all been there.',
  },
  'around-the-clock': {
    id: 'around-the-clock',
    name: 'Around the Clock',
    tagline: 'Hit every number in order - no skipping, no mercy.',
    objective: 'Be first to land every number from 1 through 20, then the bull.',
    steps: [
      'Player 1 must hit 1 (any segment) before moving on. Miss = next player’s turn.',
      'Once you hit your target number, advance to the next (2, then 3, … 20).',
      'Doubles and trebles count - a treble 4 still clears “4”.',
      'After 20, finish on the bull (outer or inner, house decides).',
      'First to complete the bull wins. No going backwards.',
    ],
    scoringHint:
      'Use the score as “how many numbers cleared” (0–21) or track the current target as a running total - pick one and stay consistent.',
    venueTip: 'Birthday groups love this one - keep a celebratory pause when someone skips ahead on trebles.',
  },
  cricket: {
    id: 'cricket',
    name: 'Cricket',
    tagline: 'Close the numbers, pile on the points, mind the bull.',
    objective: '“Close” 15–20 and bull by hitting each three times, then outscore opponents on open numbers.',
    steps: [
      'Only scores on 15, 16, 17, 18, 19, 20, and bull count.',
      'Each hit adds a mark (single = 1, double = 2, treble = 3). Three marks closes that number for you.',
      'Once you’ve closed a number, extra hits on it score points - but only if opponents haven’t closed it yet.',
      'If everyone has closed a number, it’s dead - no more points there.',
      'Win by closing everything and having the highest score, or by being the only player with open scoring numbers.',
    ],
    scoringHint:
      'Track marks in your head or use the score for running points after closes. +/− works well for point swings each visit.',
    venueTip: 'Explain “marks vs points” once at the start - saves a lot of friendly arguing later.',
  },
  killer: {
    id: 'killer',
    name: 'Killer / Bullseye Bonanza',
    tagline: 'Earn your number, become a killer, eliminate the room.',
    objective:
      'Assign each player a number, become a “killer”, then knock out rivals by hitting their doubles.',
    steps: [
      'Each player throws with their non-dominant hand for a number - that’s their target (e.g. 12).',
      'Hit your own double to become a killer (house rule: single bull sometimes counts).',
      'As a killer, hitting an opponent’s double removes a life (usually 3 lives each).',
      'Non-killers can still work toward killer status on their own number.',
      'Last player standing wins. No team kills unless you’re feeling chaotic.',
    ],
    scoringHint:
      'Use the score as lives remaining (start at 3). −1 when a double is taken. Zero = you’re out - End session when one remains.',
    venueTip:
      'Walk-in groups: keep lives visible on the board so nobody “forgets” they’re on their last leg.',
  },
  general: {
    id: 'general',
    name: 'House game',
    tagline: 'Your rules, your lane - we’ll keep the numbers honest.',
    objective: 'Whatever the venue agreed - league leg, custom format, or “we’ll figure it out”.',
    steps: [
      'Confirm format with the group before the first dart (legs, sets, start score).',
      'Agree who keeps score - Oche makes it visible to everyone anyway.',
      'Play fair; the board is watching (and maybe recording).',
      'When you’re done, end the session so it lands in match history with video if attached.',
    ],
    scoringHint:
      'Use +/− for any numeric track - high score wins, low score wins, or lives. Be consistent and call busts out loud.',
    venueTip:
      'Office leagues: name the session clearly so history doesn’t look like three identical “Quarterfinals”.',
  },
};

export const GAME_OPTIONS = (Object.keys(GAME_GUIDES) as GameId[]).map((id) => ({
  id,
  label: GAME_GUIDES[id].name,
}));

/** Infer game mode from session title (seed titles include keywords). */
export function resolveGameId(title: string): GameId {
  const t = title.toLowerCase();
  if (t.includes('501')) return '501';
  if (t.includes('around the clock') || t.includes('around-the-clock')) return 'around-the-clock';
  if (t.includes('cricket')) return 'cricket';
  if (t.includes('killer') || t.includes('bullseye') || t.includes('bonanza')) return 'killer';
  return 'general';
}

export function getGameGuide(id: GameId): GameGuide {
  return GAME_GUIDES[id];
}

export function getGameGuideForTitle(title: string): GameGuide {
  return getGameGuide(resolveGameId(title));
}

/** Opening score on the board when a session is created. */
export function startingScoreForGame(gameId: GameId, title: string): number {
  switch (gameId) {
    case '501':
      return title.toLowerCase().includes('301') ? 301 : 501;
    case 'killer':
      return 3;
    case 'around-the-clock':
    case 'cricket':
    case 'general':
      return 0;
  }
}
