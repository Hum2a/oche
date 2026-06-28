import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { api } from '@/lib/api';

/** Session detail: scoreboard + the game video (poster + metadata-only preload). */
export function SessionDetail() {
  const { id = '' } = useParams();
  const { data: session, isLoading } = useQuery({
    queryKey: ['session', id],
    queryFn: () => api.getSession(id),
  });
  if (isLoading) return <p className="text-[var(--color-muted)]">Loading…</p>;
  if (!session) return <p className="text-[var(--color-amber)]">Session not found.</p>;

  return (
    <article className="grid gap-6">
      <h1 className="text-2xl font-semibold">{session.title}</h1>
      {session.videoUrl ? (
        <video
          className="aspect-video w-full rounded-lg bg-black"
          controls
          preload="metadata"
          poster={session.videoPoster ?? undefined}
        >
          {session.hlsUrl ? <source src={session.hlsUrl} type="application/vnd.apple.mpegurl" /> : null}
          <source src={session.videoUrl} type="video/mp4" />
        </video>
      ) : (
        <p className="text-[var(--color-muted)]">No video recorded for this session.</p>
      )}
      <ul className="grid gap-2">
        {session.players.map((p) => (
          <li
            key={p.id}
            className="flex items-center justify-between rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3"
          >
            <span className="font-medium">{p.name}</span>
            <span className="score text-2xl">{p.score}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
