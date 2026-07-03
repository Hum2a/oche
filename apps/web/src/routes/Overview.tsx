import type { Session } from '@oche/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatedPanel } from '@/components/motion/AnimatedPanel';
import { GameGuideCard } from '@/components/GameGuideCard';
import { AnimatedScore } from '@/components/AnimatedScore';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { ScoreStepButton } from '@/components/ScoreStepButton';
import { resolveGameId } from '@/content/game-guides';
import { QueryEmpty, QueryError } from '@/components/QueryFeedback';
import { SessionId } from '@/components/SessionId';
import { SessionPicker } from '@/components/SessionPicker';
import { Button } from '@/components/ui/button';
import { SessionOverviewSkeleton } from '@/components/ui/skeleton';
import { useLiveSession } from '@/hooks/useLiveSession';
import { api } from '@/lib/api';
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

function SessionPanel({ id }: { id: string }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [pulse, setPulse] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);

  const { connected } = useLiveSession(id, (m) => {
    if (m.type === 'score') {
      setPulse(m.playerId);
      qc.invalidateQueries({ queryKey: ['session', id] });
    }
    if (m.type === 'status') {
      qc.invalidateQueries({ queryKey: ['session', id] });
      qc.invalidateQueries({ queryKey: ['sessions'] });
      qc.invalidateQueries({ queryKey: ['sessions', 'history'] });
    }
  });

  const {
    data: session,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['session', id],
    queryFn: () => api.getSession(id),
    refetchInterval: connected ? false : 5_000,
  });

  useEffect(() => {
    if (!pulse) return;
    const t = setTimeout(() => setPulse(null), 600);
    return () => clearTimeout(t);
  }, [pulse]);

  async function bump(playerId: string, delta: number, current: Session) {
    setSaveError(null);
    qc.setQueryData<Session>(['session', id], {
      ...current,
      players: current.players.map((p) => (p.id === playerId ? { ...p, score: p.score + delta } : p)),
    });
    try {
      await api.patchScores(id, [{ playerId, delta }]);
    } catch {
      qc.invalidateQueries({ queryKey: ['session', id] });
      setSaveError('Couldn’t save that score — we’ve put the numbers back.');
    }
  }

  async function endSession() {
    setSaveError(null);
    setEnding(true);
    try {
      await api.patchSession(id, { status: 'completed' });
      await qc.invalidateQueries({ queryKey: ['sessions'] });
      await qc.invalidateQueries({ queryKey: ['sessions', 'history'] });
    } catch {
      setSaveError('Couldn’t finish the game — give it another go.');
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
    <section>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 oche-enter-up">
        <div>
          <h1 className="text-2xl font-semibold">{session.title}</h1>
          <SessionId id={session.id} />
          <p className="mt-1 text-xs text-[var(--color-muted)]">
            {connected ? t('overview.liveConnected') : t('overview.liveReconnecting')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[var(--color-surface)] px-3 py-1 text-xs uppercase tracking-wide text-[var(--color-muted)]">
            {session.status}
          </span>
          {session.status === 'active' ? (
            <Button variant="outline" size="sm" onClick={() => void endSession()} disabled={ending}>
              {ending ? 'Ending…' : 'End session'}
            </Button>
          ) : null}
        </div>
      </div>

      {saveError ? (
        <p className="mb-4 text-sm text-[var(--color-amber)]" role="alert">
          {saveError}
        </p>
      ) : null}

      <GameGuideCard
        gameId={resolveGameId(session.title)}
        defaultOpen={session.status === 'active'}
        className="mb-6"
      />

      <ul className="oche-stagger grid gap-3" aria-live="polite" aria-atomic="false">
        {session.players.map((p) => (
          <li
            key={p.id}
            className={cn(
              'oche-surface oche-lift flex items-center justify-between rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3',
              pulse === p.id && 'oche-score-pulse',
            )}
          >
            <span className="flex items-center gap-3">
              <PlayerAvatar name={p.name} photoUrl={p.photoUrl} />
              <span className="font-medium">{p.name}</span>
            </span>
            <span className="flex items-center gap-3">
              <ScoreStepButton
                direction="down"
                label={`Decrease ${p.name}`}
                onClick={() => bump(p.id, -1, session)}
              />
              <AnimatedScore value={p.score} className="min-w-14 text-3xl" aria-label={`${p.name} score`} />
              <ScoreStepButton
                direction="up"
                label={`Increase ${p.name}`}
                onClick={() => bump(p.id, 1, session)}
              />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
