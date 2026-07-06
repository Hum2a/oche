/**
 * Seed two distinct owners so RLS isolation is demonstrable (test:rls relies on this).
 * Connects directly (DATABASE_URL) and bypasses RLS as the table owner for seeding.
 *
 * Score events follow real game semantics:
 *   - 501: start at 501, negative deltas per visit, leader = lowest remaining
 *   - Other modes: cumulative positive deltas, leader = highest total
 */
import './load-env.js';
import { eq, inArray } from 'drizzle-orm';
import { createDb } from './client.js';
import { players, scoreEvents, sessions } from './schema.js';

const OWNER_A = '11111111-1111-1111-1111-111111111111';
const OWNER_B = '22222222-2222-2222-2222-222222222222';
const SEED_OWNERS = [OWNER_A, OWNER_B];

const VIDEO_URL = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
const VIDEO_POSTER =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg';

type GameMode = '501' | 'cumulative';

type TimedVisit = {
  /** Index into the session's players array */
  playerIndex: number;
  /** Points scored this visit (always positive) */
  points: number;
  /** Minutes after session start */
  atMinute: number;
};

type SessionSpec = {
  owner: string;
  title: string;
  status: 'active' | 'completed';
  playerNames: string[];
  mode: GameMode;
  visits: TimedVisit[];
  hasVideo?: boolean;
  /** When the session started (minutes before now) */
  startedMinutesAgo: number;
};

function playerPhotoUrl(name: string): string {
  const q = new URLSearchParams({
    name,
    size: '128',
    background: 'c6f135',
    color: '171b22',
    bold: 'true',
  });
  return `https://ui-avatars.com/api/?${q}`;
}

function startScore(mode: GameMode): number {
  return mode === '501' ? 501 : 0;
}

function deltaFor(mode: GameMode, points: number): number {
  return mode === '501' ? -points : points;
}

/** Scripted legs with interleaved visits for rich analytics (race lines, pie share, momentum). */
const SESSION_SPECS: SessionSpec[] = [
  {
    owner: OWNER_A,
    title: 'Friday Night 501 - Lane 3',
    status: 'active',
    playerNames: ['Aisha', 'Ben', 'Cara'],
    mode: '501',
    startedMinutesAgo: 38,
    visits: [
      // Aisha surges with a 180, sits on 40 left; Ben grinding; Cara quiet
      { playerIndex: 0, points: 60, atMinute: 0 },
      { playerIndex: 1, points: 55, atMinute: 2 },
      { playerIndex: 2, points: 21, atMinute: 4 },
      { playerIndex: 0, points: 45, atMinute: 6 },
      { playerIndex: 1, points: 56, atMinute: 9 },
      { playerIndex: 2, points: 60, atMinute: 11 },
      { playerIndex: 0, points: 180, atMinute: 14 },
      { playerIndex: 1, points: 60, atMinute: 17 },
      { playerIndex: 1, points: 60, atMinute: 19 },
      { playerIndex: 0, points: 76, atMinute: 22 },
      { playerIndex: 1, points: 60, atMinute: 25 },
      { playerIndex: 2, points: 45, atMinute: 28 },
      { playerIndex: 1, points: 45, atMinute: 31 },
      { playerIndex: 0, points: 100, atMinute: 34 },
      { playerIndex: 1, points: 60, atMinute: 36 },
    ],
  },
  {
    owner: OWNER_A,
    title: 'Office League - Quarterfinal',
    status: 'completed',
    playerNames: ['Dan', 'Eve'],
    mode: '501',
    hasVideo: true,
    startedMinutesAgo: 60 * 24 * 3 + 50,
    visits: [
      // Eve leads mid-leg; Dan closes with 32 left
      { playerIndex: 1, points: 95, atMinute: 0 },
      { playerIndex: 0, points: 80, atMinute: 3 },
      { playerIndex: 1, points: 60, atMinute: 6 },
      { playerIndex: 0, points: 57, atMinute: 9 },
      { playerIndex: 0, points: 100, atMinute: 12 },
      { playerIndex: 1, points: 85, atMinute: 15 },
      { playerIndex: 0, points: 45, atMinute: 18 },
      { playerIndex: 1, points: 76, atMinute: 21 },
      { playerIndex: 0, points: 60, atMinute: 24 },
      { playerIndex: 1, points: 100, atMinute: 27 },
      { playerIndex: 0, points: 40, atMinute: 30 },
      { playerIndex: 0, points: 87, atMinute: 33 },
    ],
  },
  {
    owner: OWNER_A,
    title: 'Birthday Bash - Around the Clock',
    status: 'active',
    playerNames: ['Finn', 'Gita', 'Hugo', 'Ivy'],
    mode: 'cumulative',
    startedMinutesAgo: 22,
    visits: [
      { playerIndex: 0, points: 1, atMinute: 0 },
      { playerIndex: 1, points: 2, atMinute: 1 },
      { playerIndex: 2, points: 1, atMinute: 2 },
      { playerIndex: 3, points: 1, atMinute: 3 },
      { playerIndex: 0, points: 2, atMinute: 4 },
      { playerIndex: 1, points: 2, atMinute: 5 },
      { playerIndex: 0, points: 3, atMinute: 6 },
      { playerIndex: 2, points: 2, atMinute: 7 },
      { playerIndex: 3, points: 1, atMinute: 8 },
      { playerIndex: 1, points: 2, atMinute: 9 },
      { playerIndex: 0, points: 1, atMinute: 10 },
      { playerIndex: 2, points: 1, atMinute: 11 },
      { playerIndex: 3, points: 1, atMinute: 12 },
      { playerIndex: 1, points: 2, atMinute: 13 },
      { playerIndex: 0, points: 3, atMinute: 14 },
      { playerIndex: 2, points: 3, atMinute: 15 },
      { playerIndex: 3, points: 1, atMinute: 16 },
      { playerIndex: 1, points: 2, atMinute: 17 },
      { playerIndex: 0, points: 2, atMinute: 18 },
      { playerIndex: 3, points: 1, atMinute: 19 },
      { playerIndex: 2, points: 2, atMinute: 20 },
    ],
  },
  {
    owner: OWNER_B,
    title: 'Members Cup - Heat 1',
    status: 'completed',
    playerNames: ['Jack', 'Kira'],
    mode: '501',
    hasVideo: true,
    startedMinutesAgo: 60 * 24 * 5 + 35,
    visits: [
      // Jack checks out; Kira finishes 56 left after a tight race
      { playerIndex: 0, points: 100, atMinute: 0 },
      { playerIndex: 1, points: 95, atMinute: 2 },
      { playerIndex: 1, points: 85, atMinute: 5 },
      { playerIndex: 0, points: 140, atMinute: 8 },
      { playerIndex: 1, points: 100, atMinute: 11 },
      { playerIndex: 0, points: 100, atMinute: 14 },
      { playerIndex: 1, points: 85, atMinute: 17 },
      { playerIndex: 0, points: 85, atMinute: 20 },
      { playerIndex: 1, points: 80, atMinute: 23 },
      { playerIndex: 0, points: 76, atMinute: 26 },
    ],
  },
  {
    owner: OWNER_B,
    title: 'Walk-in - Bullseye Bonanza',
    status: 'active',
    playerNames: ['Leo', 'Mia'],
    mode: 'cumulative',
    startedMinutesAgo: 14,
    visits: [
      { playerIndex: 0, points: 3, atMinute: 0 },
      { playerIndex: 1, points: 2, atMinute: 2 },
      { playerIndex: 0, points: 5, atMinute: 4 },
      { playerIndex: 1, points: 3, atMinute: 6 },
      { playerIndex: 0, points: 2, atMinute: 8 },
      { playerIndex: 1, points: 4, atMinute: 10 },
      { playerIndex: 0, points: 4, atMinute: 11 },
      { playerIndex: 1, points: 2, atMinute: 12 },
      { playerIndex: 0, points: 3, atMinute: 13 },
    ],
  },
  {
    owner: OWNER_B,
    title: 'Charity Night - Final',
    status: 'completed',
    playerNames: ['Nina', 'Omar', 'Priya'],
    mode: '501',
    hasVideo: true,
    startedMinutesAgo: 60 * 24 * 7 + 55,
    visits: [
      // Nina closes on 12; Omar nearly catches; Priya steady but behind
      { playerIndex: 2, points: 45, atMinute: 0 },
      { playerIndex: 1, points: 60, atMinute: 3 },
      { playerIndex: 0, points: 85, atMinute: 6 },
      { playerIndex: 2, points: 55, atMinute: 9 },
      { playerIndex: 1, points: 45, atMinute: 12 },
      { playerIndex: 0, points: 60, atMinute: 15 },
      { playerIndex: 1, points: 100, atMinute: 18 },
      { playerIndex: 2, points: 40, atMinute: 21 },
      { playerIndex: 0, points: 140, atMinute: 24 },
      { playerIndex: 1, points: 85, atMinute: 27 },
      { playerIndex: 2, points: 60, atMinute: 30 },
      { playerIndex: 0, points: 45, atMinute: 33 },
      { playerIndex: 1, points: 60, atMinute: 36 },
      { playerIndex: 2, points: 45, atMinute: 39 },
      { playerIndex: 0, points: 80, atMinute: 42 },
      { playerIndex: 1, points: 103, atMinute: 45 },
      { playerIndex: 0, points: 79, atMinute: 48 },
      { playerIndex: 2, points: 100, atMinute: 51 },
    ],
  },
];

async function seedSession(db: ReturnType<typeof createDb>, spec: SessionSpec): Promise<void> {
  const now = Date.now();
  const sessionStart = new Date(now - spec.startedMinutesAgo * 60_000);
  const sortedVisits = [...spec.visits].sort((a, b) => a.atMinute - b.atMinute);
  const lastVisitMinute = sortedVisits.at(-1)?.atMinute ?? 0;
  const sessionEnd = new Date(sessionStart.getTime() + lastVisitMinute * 60_000);

  const [session] = await db
    .insert(sessions)
    .values({
      ownerId: spec.owner,
      title: spec.title,
      status: spec.status,
      videoUrl: spec.hasVideo ? VIDEO_URL : null,
      videoPoster: spec.hasVideo ? VIDEO_POSTER : null,
      createdAt: sessionStart,
      updatedAt: spec.status === 'completed' ? sessionEnd : new Date(now - 60_000),
    })
    .returning();

  const initial = startScore(spec.mode);
  const runningScores = spec.playerNames.map(() => initial);

  const playerRows = [];
  for (let i = 0; i < spec.playerNames.length; i++) {
    const [player] = await db
      .insert(players)
      .values({
        sessionId: session!.id,
        name: spec.playerNames[i]!,
        score: initial,
        position: i,
        photoUrl: playerPhotoUrl(spec.playerNames[i]!),
      })
      .returning();
    playerRows.push(player!);
  }

  for (const visit of sortedVisits) {
    const delta = deltaFor(spec.mode, visit.points);
    runningScores[visit.playerIndex]! += delta;
    const eventTime = new Date(sessionStart.getTime() + visit.atMinute * 60_000);

    await db.insert(scoreEvents).values({
      playerId: playerRows[visit.playerIndex]!.id,
      delta,
      newScore: runningScores[visit.playerIndex]!,
      createdAt: eventTime,
    });
  }

  for (let i = 0; i < playerRows.length; i++) {
    await db.update(players).set({ score: runningScores[i]! }).where(eq(players.id, playerRows[i]!.id));
  }
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required for seeding');
  const db = createDb(url);

  // Idempotent: replace demo sessions for the two seed owners only (safe on prod).
  await db.delete(sessions).where(inArray(sessions.ownerId, SEED_OWNERS)); // cascades to players + score_events

  for (const spec of SESSION_SPECS) {
    await seedSession(db, spec);
  }

  const totalVisits = SESSION_SPECS.reduce((n, s) => n + s.visits.length, 0);
  // eslint-disable-next-line no-console
  console.log(
    `Seeded ${SESSION_SPECS.length} sessions across 2 owners (A + B) with ${totalVisits} score events - analytics ready.`,
  );
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
