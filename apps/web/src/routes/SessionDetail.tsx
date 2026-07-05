import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SessionAnalyticsPanel } from '@/components/analytics/SessionAnalyticsPanel';
import { GameGuideCard } from '@/components/GameGuideCard';
import { resolveGameId } from '@/content/game-guides';
import { AnimatedScore } from '@/components/AnimatedScore';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { QueryError } from '@/components/QueryFeedback';
import { ScorecardPreviewModal } from '@/components/ScorecardPreviewModal';
import { ScoreTimeline } from '@/components/ScoreTimeline';
import { SessionId } from '@/components/SessionId';
import { SessionMediaSection } from '@/components/SessionMediaSection';
import { SessionVideo, type SessionVideoHandle } from '@/components/SessionVideo';
import { Button } from '@/components/ui/button';
import { SessionDetailSkeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { ScorecardLabels } from '@/lib/export-scorecard';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

/** Session detail: scoreboard, score timeline, video, and media upload. */
export function SessionDetail() {
  const { id = '' } = useParams();
  const { ownerId, switchingVenue } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const videoRef = useRef<SessionVideoHandle>(null);
  const [scorecardOpen, setScorecardOpen] = useState(false);
  const {
    data: session,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['session', ownerId, id],
    queryFn: () => api.getSession(id),
    enabled: Boolean(ownerId) && Boolean(id) && !switchingVenue,
  });

  const scorecardLabels: ScorecardLabels = {
    title: t('scorecard.title'),
    session: t('scorecard.session'),
    status: t('scorecard.status'),
    date: t('scorecard.date'),
    players: t('scorecard.players'),
    events: t('scorecard.events'),
    player: t('scorecard.player'),
    score: t('scorecard.score'),
    delta: t('scorecard.delta'),
    when: t('scorecard.when'),
    footer: t('scorecard.footer'),
  };

  function handleBack() {
    if (window.history.length > 1) navigate(-1);
    else navigate('/history');
  }

  if (switchingVenue || !ownerId) return <SessionDetailSkeleton />;
  if (isLoading) return <SessionDetailSkeleton />;
  if (error || !session) {
    return (
      <QueryError
        message={t('sessionDetail.notFound')}
        onRetry={() => void refetch()}
        retrying={isRefetching}
        action={
          <Button type="button" variant="outline" onClick={handleBack}>
            {t('sessionDetail.back')}
          </Button>
        }
      />
    );
  }

  const gameId = resolveGameId(session.title);
  const topScore = Math.max(...session.players.map((p) => p.score));
  const leaderIds = new Set(
    session.players.filter((p) => p.score === topScore && topScore > 0).map((p) => p.id),
  );

  return (
    <article className="oche-enter-up grid gap-6">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="oche-press -ml-2 w-fit gap-1.5 text-[var(--color-muted)] hover:text-[var(--color-chalk)]"
        onClick={handleBack}
      >
        <span aria-hidden className="text-base leading-none">
          ←
        </span>
        {t('sessionDetail.back')}
      </Button>

      <header className="oche-enter-up flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{session.title}</h1>
          <SessionId id={session.id} />
          <p className="text-sm text-[var(--color-muted)] capitalize">{session.status}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="oche-export-slide"
          onClick={() => setScorecardOpen(true)}
        >
          {t('sessionDetail.exportScorecard')}
        </Button>
      </header>

      <GameGuideCard gameId={gameId} className="mb-2" />

      {session.videoUrl ? (
        <SessionVideo
          ref={videoRef}
          videoUrl={session.videoUrl}
          videoPoster={session.videoPoster}
          hlsUrl={session.hlsUrl}
        />
      ) : (
        <p className="text-[var(--color-muted)]">{t('sessionDetail.noVideo')}</p>
      )}

      {online ? <SessionMediaSection sessionId={session.id} hasVideo={Boolean(session.videoUrl)} /> : null}

      <ul className="oche-stagger grid gap-2">
        {session.players.map((p) => (
          <li
            key={p.id}
            className={`oche-surface oche-lift flex items-center justify-between rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3 ${leaderIds.has(p.id) ? 'oche-winner-row pl-6' : ''}`}
          >
            <span className="flex items-center gap-3">
              <PlayerAvatar name={p.name} photoUrl={p.photoUrl} />
              <span className="font-medium">{p.name}</span>
            </span>
            <AnimatedScore value={p.score} className="text-2xl" aria-label={`${p.name} score`} />
          </li>
        ))}
      </ul>

      <SessionAnalyticsPanel session={session} gameId={gameId} mode="final" className="mt-2" />

      <ScoreTimeline
        events={session.scoreEvents}
        players={session.players}
        onVisitSelect={
          session.videoUrl
            ? (visitIndex, visitCount) => {
                const ratio = visitCount > 1 ? visitIndex / (visitCount - 1) : 0;
                videoRef.current?.seekToRatio(ratio);
              }
            : undefined
        }
      />

      <ScorecardPreviewModal
        open={scorecardOpen}
        onClose={() => setScorecardOpen(false)}
        session={session}
        labels={scorecardLabels}
        gameId={gameId}
      />
    </article>
  );
}
