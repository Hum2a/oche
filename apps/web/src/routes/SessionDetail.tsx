import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { QueryError } from '@/components/QueryFeedback';
import { ScoreTimeline } from '@/components/ScoreTimeline';
import { SessionId } from '@/components/SessionId';
import { Button } from '@/components/ui/button';
import { SessionDetailSkeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';

/** Session detail: scoreboard, score timeline, and game video. */
export function SessionDetail() {
  const { id = '' } = useParams();
  const {
    data: session,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['session', id],
    queryFn: () => api.getSession(id),
    enabled: Boolean(id),
  });

  if (isLoading) return <SessionDetailSkeleton />;
  if (error || !session) {
    return (
      <QueryError
        message="Session not found or couldn’t be loaded."
        onRetry={() => void refetch()}
        retrying={isRefetching}
        action={
          <Button asChild variant="outline">
            <Link to="/history">Back to history</Link>
          </Button>
        }
      />
    );
  }

  return (
    <article className="grid gap-6">
      <header>
        <h1 className="text-2xl font-semibold">{session.title}</h1>
        <SessionId id={session.id} />
        <p className="text-sm text-[var(--color-muted)] capitalize">{session.status}</p>
      </header>

      {session.videoUrl ? (
        <video
          className="aspect-video w-full max-w-3xl rounded-lg bg-black"
          controls
          preload="metadata"
          width={1280}
          height={720}
          poster={session.videoPoster ?? undefined}
        >
          {session.hlsUrl ? <source src={session.hlsUrl} type="application/vnd.apple.mpegurl" /> : null}
          <source src={session.videoUrl} type="video/mp4" />
          <track kind="captions" />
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
            <span className="flex items-center gap-3">
              <PlayerAvatar name={p.name} photoUrl={p.photoUrl} />
              <span className="font-medium">{p.name}</span>
            </span>
            <span className="score text-2xl">{p.score}</span>
          </li>
        ))}
      </ul>

      <ScoreTimeline events={session.scoreEvents} players={session.players} />
    </article>
  );
}
