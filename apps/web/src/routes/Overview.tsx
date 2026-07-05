import type { Session } from '@oche/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LiquidWipe } from '@/components/motion/LiquidWipe';
import { MilestoneBanner } from '@/components/motion/MilestoneBanner';
import { AnimatedPanel } from '@/components/motion/AnimatedPanel';
import { useMotionBurst } from '@/components/motion/MotionBurstContext';
import { GameGuideCard } from '@/components/GameGuideCard';
import { SessionAnalyticsPanel } from '@/components/analytics/SessionAnalyticsPanel';
import { LiveSessionProgress } from '@/components/LiveSessionProgress';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { ScoreEditor } from '@/components/ScoreEditor';
import { ScoreStepButton } from '@/components/ScoreStepButton';
import { resolveGameId } from '@/content/game-guides';
import { QueryEmpty, QueryError } from '@/components/QueryFeedback';
import { SessionId } from '@/components/SessionId';
import { SessionPicker } from '@/components/SessionPicker';
import { Button } from '@/components/ui/button';
import { SessionOverviewSkeleton } from '@/components/ui/skeleton';
import { useLiveSession } from '@/hooks/useLiveSession';
import { useScoreCelebration } from '@/hooks/useScoreCelebration';
import { useScoreOutbox } from '@/hooks/useScoreOutbox';
import { api } from '@/lib/api';
import { computeSessionProgress, playerProgressFor } from '@/lib/session-progress';
import { useLiveStatus } from '@/lib/live-status';
import { shouldApplyWsScoreUpdate } from '@/lib/ws-score';
import { cn } from '@/lib/utils';

/** Primary screen: active sessions with picker, editable live scores, and end-session. */
export function Overview() {
  const { t } = useTranslation();
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => api.listSessions(),
  });

  const activeSessions = useMemo(() => data?.data.filter((s) => s.status === 'active') ?? [], [data?.data]);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const panelId = useMemo(() => {
    if (!activeSessions.length) return null;
    if (selectedId && activeSessions.some((s) => s.id === selectedId)) return selectedId;
    return activeSessions[0]!.id;
  }, [activeSessions, selectedId]);

  if (isLoading) return <SessionOverviewSkeleton />;
  if (error) {
    return (
      <QueryError
        message={t('overview.loadError')}
        onRetry={() => void refetch()}
        retrying={isRefetching}
      />
    );
  }
  if (!activeSessions.length) {
    return (
      <QueryEmpty
        title="No active sessions"
        hint="Start a new game or pick one from match history."
        action={
          <Button asChild>
            <Link to="/sessions/new">Create a session</Link>
          </Button>
        }
      />
    );
  }

  if (!panelId) return <SessionOverviewSkeleton />;

  return (
    <>
      {activeSessions.length > 1 ? (
        <SessionPicker sessions={activeSessions} selectedId={panelId} onSelect={setSelectedId} />
      ) : null}
      <AnimatedPanel panelKey={panelId} index={activeSessions.findIndex((s) => s.id === panelId)}>
        <SessionPanel id={panelId} />
      </AnimatedPanel>
    </>
  );
}

function appendScoreEvent(current: Session, playerId: string, delta: number, newScore: number): Session {
  return {
    ...current,
    scoreEvents: [
      ...(current.scoreEvents ?? []),
      {
        id: crypto.randomUUID(),
        playerId,
        delta,
        newScore,
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

function SessionPanel({ id }: { id: string }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { setConnected } = useLiveStatus();
  const { spawnBurst } = useMotionBurst();
  const {
    milestone,
    clearMilestone,
    pulseId,
    pulseRemote,
    celebrateBump,
    celebrateRemote,
  } = useScoreCelebration();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);
  const [liquidPhase, setLiquidPhase] = useState<'idle' | 'rise' | 'reveal'>('idle');
  const [completedStamp, setCompletedStamp] = useState(false);

  const onScoreSyncError = useCallback(() => {
    qc.invalidateQueries({ queryKey: ['session', id] });
    setSaveError('Couldn’t save that score - we’ve put the numbers back.');
  }, [qc, id]);

  const { enqueue: enqueueScore, flushAll: flushScores, setAbsolute, hasPendingSync } =
    useScoreOutbox({ sessionId: id, onSyncError: onScoreSyncError });

  const { connected } = useLiveSession(id, (m) => {
    if (m.type === 'score') {
      let applied = false;
      qc.setQueryData<Session>(['session', id], (prev) => {
        if (!prev) return prev;
        const player = prev.players.find((p) => p.id === m.playerId);
        if (
          !player ||
          !shouldApplyWsScoreUpdate(
            player.score,
            m.newScore,
            m.delta,
            hasPendingSync(m.playerId),
          )
        ) {
          return prev;
        }
        applied = true;
        return appendScoreEvent(
          {
            ...prev,
            players: prev.players.map((p) =>
              p.id === m.playerId ? { ...p, score: m.newScore } : p,
            ),
          },
          m.playerId,
          m.delta,
          m.newScore,
        );
      });
      if (applied) celebrateRemote(m.playerId, m.newScore);
    }
    if (m.type === 'status') {
      qc.invalidateQueries({ queryKey: ['session', id] });
      qc.invalidateQueries({ queryKey: ['sessions'] });
      qc.invalidateQueries({ queryKey: ['sessions', 'history'] });
    }
  });

  useEffect(() => {
    setConnected(connected);
  }, [connected, setConnected]);

  const {
    data: session,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['session', id],
    queryFn: async () => {
      const server = await api.getSession(id);
      const cached = qc.getQueryData<Session>(['session', id]);
      if (!cached) return server;
      return {
        ...server,
        players: server.players.map((sp) => {
          if (!hasPendingSync(sp.id)) return sp;
          const cachedPlayer = cached.players.find((p) => p.id === sp.id);
          return cachedPlayer ? { ...sp, score: cachedPlayer.score } : sp;
        }),
        scoreEvents:
          (cached.scoreEvents?.length ?? 0) >= (server.scoreEvents?.length ?? 0)
            ? cached.scoreEvents
            : server.scoreEvents,
      };
    },
    staleTime: connected ? Infinity : 5_000,
    refetchInterval: connected ? false : 5_000,
    refetchOnMount: connected ? false : true,
    refetchOnWindowFocus: !connected,
  });

  const gameId = resolveGameId(session?.title ?? '');
  const progress = useMemo(
    () => (session ? computeSessionProgress(session, gameId) : null),
    [session, gameId],
  );
  const playerNames = useMemo(
    () => new Map(session?.players.map((p) => [p.id, p.name]) ?? []),
    [session?.players],
  );

  async function bump(playerId: string, delta: number, sourceEl?: HTMLElement | null) {
    setSaveError(null);
    const current = qc.getQueryData<Session>(['session', id]);
    if (!current) return;

    const player = current.players.find((p) => p.id === playerId);
    const prevScore = player?.score ?? 0;
    const newScore = prevScore + delta;
    if (newScore === prevScore) return;

    qc.setQueryData<Session>(
      ['session', id],
      appendScoreEvent(
        {
          ...current,
          players: current.players.map((p) => (p.id === playerId ? { ...p, score: newScore } : p)),
        },
        playerId,
        delta,
        newScore,
      ),
    );

    celebrateBump(playerId, prevScore, newScore, delta, sourceEl);
    enqueueScore(playerId, delta);
  }

  async function overwriteScore(playerId: string, newScore: number) {
    setSaveError(null);
    const current = qc.getQueryData<Session>(['session', id]);
    if (!current) return;

    const player = current.players.find((p) => p.id === playerId);
    const prevScore = player?.score ?? 0;
    if (newScore === prevScore) return;
    const delta = newScore - prevScore;

    qc.setQueryData<Session>(
      ['session', id],
      appendScoreEvent(
        {
          ...current,
          players: current.players.map((p) => (p.id === playerId ? { ...p, score: newScore } : p)),
        },
        playerId,
        delta,
        newScore,
      ),
    );

    celebrateBump(playerId, prevScore, newScore, delta);
    await setAbsolute(playerId, newScore);
  }

  async function endSession() {
    setSaveError(null);
    setEnding(true);
    setLiquidPhase('rise');
    try {
      await flushScores();
      await api.patchSession(id, { status: 'completed' });
      setLiquidPhase('reveal');
      spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 'celebration');
      setCompletedStamp(true);
      window.setTimeout(() => setLiquidPhase('idle'), 700);
      await qc.invalidateQueries({ queryKey: ['sessions'] });
      await qc.invalidateQueries({ queryKey: ['sessions', 'history'] });
    } catch {
      setLiquidPhase('idle');
      setSaveError('Couldn’t finish the game - give it another go.');
    } finally {
      setEnding(false);
    }
  }

  if (isLoading) return <SessionOverviewSkeleton />;
  if (error || !session) {
    return (
      <QueryError
        message={t('overview.sessionLoadError')}
        onRetry={() => void refetch()}
        retrying={isRefetching}
      />
    );
  }

  return (
    <section className="relative">
      <MilestoneBanner milestone={milestone} onDismiss={clearMilestone} />
      <LiquidWipe active={liquidPhase === 'rise'} variant="rise" />
      <LiquidWipe active={liquidPhase === 'reveal'} variant="reveal" />

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 oche-enter-up">
        <div>
          <h1 className="text-2xl font-semibold">{session.title}</h1>
          <SessionId id={session.id} />
          <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
            <span
              className={cn(
                'inline-block h-1.5 w-1.5 rounded-full',
                connected ? 'bg-[var(--color-oche)]' : 'bg-[var(--color-amber)]',
              )}
              aria-hidden
            />
            {connected ? t('overview.liveConnected') : t('overview.liveReconnecting')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'rounded-full bg-[var(--color-surface)] px-3 py-1 text-xs uppercase tracking-wide text-[var(--color-muted)]',
              completedStamp && 'oche-session-complete bg-[var(--color-oche)]/20 text-[var(--color-oche)]',
            )}
          >
            {completedStamp ? 'completed' : session.status}
          </span>
          {session.status === 'active' && !completedStamp ? (
            <Button variant="outline" size="sm" onClick={() => void endSession()} disabled={ending}>
              {ending ? 'Ending…' : 'End session'}
            </Button>
          ) : null}
        </div>
      </div>

      {saveError ? (
        <p className="oche-shake mb-4 text-sm text-[var(--color-amber)]" role="alert">
          {saveError}
        </p>
      ) : null}

      {progress ? <LiveSessionProgress progress={progress} playerNames={playerNames} /> : null}

      <GameGuideCard gameId={gameId} defaultOpen={false} className="mb-6" />

      <ul className="grid gap-3" aria-live="polite" aria-atomic="false">
        {session.players.map((p) => {
          const stats = progress ? playerProgressFor(progress, p.id) : undefined;
          const is501 = gameId === '501';

          return (
          <li
            key={p.id}
            className={cn(
              'oche-score-row group/score relative flex flex-col gap-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between',
              pulseId === p.id && pulseRemote && 'oche-score-pulse-remote',
              pulseId === p.id && !pulseRemote && 'oche-score-pulse-local',
              stats?.isLeader && 'border-[var(--color-oche)]/30',
            )}
          >
            <div className="min-w-0 flex-1">
              <span className="flex items-center gap-3">
                <PlayerAvatar
                  name={p.name}
                  photoUrl={p.photoUrl}
                  className={pulseId === p.id && pulseRemote ? 'ring-2 ring-[var(--color-oche)]/60' : undefined}
                />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{p.name}</span>
                    {stats?.isLeader ? (
                      <span className="rounded-full bg-[var(--color-oche)]/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--color-oche)]">
                        Leading
                      </span>
                    ) : null}
                    {stats?.inCheckout ? (
                      <span className="rounded-full bg-[var(--color-amber)]/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--color-amber)]">
                        Checkout
                      </span>
                    ) : null}
                  </span>
                  {stats && is501 && stats.progressPct != null ? (
                    <div className="flex items-center gap-2">
                      <div
                        className="h-1.5 max-w-40 flex-1 overflow-hidden rounded-full bg-[var(--color-line)]"
                        role="progressbar"
                        aria-valuenow={stats.progressPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${p.name} checkout progress`}
                      >
                        <div
                          className="h-full rounded-full bg-[var(--color-oche)] transition-[width] duration-[var(--duration-normal)]"
                          style={{ width: `${stats.progressPct}%` }}
                        />
                      </div>
                      <span className="text-[10px] tabular-nums text-[var(--color-muted)]">
                        {stats.score} left · {stats.progressPct}%
                      </span>
                    </div>
                  ) : null}
                  <span className="text-xs text-[var(--color-muted)]">
                    {stats?.lastVisit != null ? `Last visit ${stats.lastVisit}` : 'No visits yet'}
                    {stats && stats.visits > 0 ? ` · ${stats.visits} visit${stats.visits === 1 ? '' : 's'}` : ''}
                  </span>
                </span>
              </span>
            </div>
            <span className="flex shrink-0 items-center justify-end gap-3">
              <ScoreStepButton
                direction="down"
                label={`Decrease ${p.name}`}
                onClick={(e) => void bump(p.id, -1, e.currentTarget)}
              />
              <ScoreEditor
                playerName={p.name}
                score={p.score}
                onSave={(next) => overwriteScore(p.id, next)}
              />
              <ScoreStepButton
                direction="up"
                label={`Increase ${p.name}`}
                onClick={(e) => void bump(p.id, 1, e.currentTarget)}
              />
            </span>
          </li>
          );
        })}
      </ul>

      {completedStamp ? (
        <SessionAnalyticsPanel session={session} gameId={gameId} mode="final" debut className="mt-6" />
      ) : (
        <SessionAnalyticsPanel session={session} gameId={gameId} mode="live" className="mt-6" />
      )}
    </section>
  );
}
