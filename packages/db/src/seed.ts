/**
 * Seed two distinct owners so RLS isolation is demonstrable (test:rls relies on this).
 * Connects directly (DATABASE_URL) and bypasses RLS as the table owner for seeding.
 */
import './load-env.js';
import { createDb } from './client.js';
import { players, scoreEvents, sessions } from './schema.js';

const OWNER_A = '11111111-1111-1111-1111-111111111111';
const OWNER_B = '22222222-2222-2222-2222-222222222222';

function playerPhotoUrl(name: string): string {
  const q = new URLSearchParams({ name, size: '128', background: 'c6f135', color: '171b22', bold: 'true' });
  return `https://ui-avatars.com/api/?${q}`;
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required for seeding');
  const db = createDb(url);

  // Idempotent: clear prior seed rows for these owners.
  await db.delete(sessions); // cascades to players + score_events

  const rows = [
    {
      owner: OWNER_A,
      title: 'Friday Night 501 - Lane 3',
      status: 'active' as const,
      players: ['Aisha', 'Ben', 'Cara'],
    },
    {
      owner: OWNER_A,
      title: 'Office League - Quarterfinal',
      status: 'completed' as const,
      players: ['Dan', 'Eve'],
      hasVideo: true,
    },
    {
      owner: OWNER_A,
      title: 'Birthday Bash - Around the Clock',
      status: 'active' as const,
      players: ['Finn', 'Gita', 'Hugo', 'Ivy'],
    },
    {
      owner: OWNER_B,
      title: 'Members Cup - Heat 1',
      status: 'completed' as const,
      players: ['Jack', 'Kira'],
      hasVideo: true,
    },
    {
      owner: OWNER_B,
      title: 'Walk-in - Bullseye Bonanza',
      status: 'active' as const,
      players: ['Leo', 'Mia'],
    },
    {
      owner: OWNER_B,
      title: 'Charity Night - Final',
      status: 'completed' as const,
      players: ['Nina', 'Omar', 'Priya'],
      hasVideo: true,
    },
  ];

  for (const r of rows) {
    const [s] = await db
      .insert(sessions)
      .values({
        ownerId: r.owner,
        title: r.title,
        status: r.status,
        videoUrl: r.hasVideo
          ? 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
          : null,
        videoPoster: r.hasVideo
          ? 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg'
          : null,
      })
      .returning();

    let pos = 0;
    for (const name of r.players) {
      const score = Math.floor(Math.random() * 180);
      const [p] = await db
        .insert(players)
        .values({ sessionId: s!.id, name, score, position: pos++, photoUrl: playerPhotoUrl(name) })
        .returning();
      await db.insert(scoreEvents).values({ playerId: p!.id, delta: score, newScore: score });
    }
  }

  // eslint-disable-next-line no-console
  console.log('Seeded 6 sessions across 2 owners (A + B) - RLS isolation ready.');
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
