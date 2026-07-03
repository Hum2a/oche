import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { GameGuideCard } from '@/components/GameGuideCard';
import { resolveGameId } from '@/content/game-guides';
import { AnimatedScore } from '@/components/AnimatedScore';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { QueryError } from '@/components/QueryFeedback';
import { ScoreTimeline } from '@/components/ScoreTimeline';
import { SessionId } from '@/components/SessionId';
import { SessionMediaSection } from '@/components/SessionMediaSection';
import { SessionVideo } from '@/components/SessionVideo';
import { Button } from '@/components/ui/button';
import { SessionDetailSkeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';

/** Session detail: scoreboard, score timeline, video, and media upload. */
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
    <article className="oche-enter-up grid gap-6">
      <header className="oche-enter-up">
        <h1 className="text-2xl font-semibold">{session.title}</h1>
        <SessionId id={session.id} />
        <p className="text-sm text-[var(--color-muted)] capitalize">{session.status}</p>
      </header>

      <GameGuideCard gameId={resolveGameId(session.title)} className="mb-2" />

      {session.videoUrl ? (
        <SessionVideo videoUrl={session.videoUrl} videoPoster={session.videoPoster} hlsUrl={session.hlsUrl} />
      ) : (
        <p className="text-[var(--color-muted)]">No video recorded for this session.</p>
      )}

      <SessionMediaSection sessionId={session.id} hasVideo={Boolean(session.videoUrl)} />

      <ul className="oche-stagger grid gap-2">
        {session.players.map((p) => (
          <li
            key={p.id}
            className="oche-surface oche-lift flex items-center justify-between rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3"
          >
            <span className="flex items-center gap-3">
              <PlayerAvatar name={p.name} photoUrl={p.photoUrl} />
              <span className="font-medium">{p.name}</span>
            </span>
            <AnimatedScore value={p.score} className="text-2xl" aria-label={`${p.name} score`} />
          </li>
        ))}
      </ul>

      <ScoreTimeline events={session.scoreEvents} players={session.players} />
    </article>
  );
}
