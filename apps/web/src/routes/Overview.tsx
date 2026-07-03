import type { Session } from '@oche/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { SessionId } from '@/components/SessionId';
import { useLiveSession } from '@/hooks/useLiveSession';
import { api } from '@/lib/api';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

/** Primary screen: the most recent active session with editable, live scores. */
export function Overview() {
  const { data, isLoading, error } = useQuery({ queryKey: ['sessions'], queryFn: api.listSessions });
  const firstActive = data?.data.find((s) => s.status === 'active') ?? data?.data[0];

  if (isLoading) return <p className="text-[var(--color-muted)]">Loading sessions…</p>;
  if (error)
    return <p className="text-[var(--color-amber)]">Couldn’t load sessions. Check the API is running.</p>;
  if (!firstActive)
    return (
      <section className="grid gap-4">
        <p className="text-[var(--color-muted)]">No sessions yet.</p>
        <Button asChild>
          <Link to="/sessions/new">Create a session</Link>
        </Button>
      </section>
    );

  return <SessionPanel id={firstActive.id} />;
}

function SessionPanel({ id }: { id: string }) {
  const qc = useQueryClient();
  const [pulse, setPulse] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { connected } = useLiveSession(id, (m) => {
    if (m.type === 'score') {
      setPulse(m.playerId);
      qc.invalidateQueries({ queryKey: ['session', id] });
    }
    if (m.type === 'status') {
      qc.invalidateQueries({ queryKey: ['session', id] });
      qc.invalidateQueries({ queryKey: ['sessions'] });
    }
  });

  const { data: session } = useQuery({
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
      setSaveError('Score update failed — reverted.');
    }
  }

  if (!session) return null;

  return (
    <section>
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{session.title}</h1>
          <SessionId id={session.id} />
          <p className="mt-1 text-xs text-[var(--color-muted)]">
            {connected ? 'Live' : 'Polling every 5s (WebSocket reconnecting…)'}
          </p>
        </div>
        <span className="rounded-full bg-[var(--color-surface)] px-3 py-1 text-xs uppercase tracking-wide text-[var(--color-muted)]">
          {session.status}
        </span>
      </div>

      {saveError ? (
        <p className="mb-4 text-sm text-[var(--color-amber)]" role="alert">
          {saveError}
        </p>
      ) : null}

      <ul className="grid gap-3" aria-live="polite" aria-atomic="false">
        {session.players.map((p) => (
          <li key={p.id} className={cnPulse(pulse === p.id)}>
            <span className="flex items-center gap-3">
              <PlayerAvatar name={p.name} photoUrl={p.photoUrl} />
              <span className="font-medium">{p.name}</span>
            </span>
            <span className="flex items-center gap-3">
              <button
                type="button"
                className="h-8 w-8 rounded-md bg-[var(--color-line)]"
                aria-label={`Decrease ${p.name}`}
                onClick={() => bump(p.id, -1, session)}
              >
                −
              </button>
              <span className="score min-w-14 text-right text-3xl" aria-label={`${p.name} score`}>
                {p.score}
              </span>
              <button
                type="button"
                className="h-8 w-8 rounded-md bg-[var(--color-oche)] text-black"
                aria-label={`Increase ${p.name}`}
                onClick={() => bump(p.id, 1, session)}
              >
                +
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function cnPulse(active: boolean) {
  const motion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? ''
      : 'transition-colors duration-300';
  return [
    'flex items-center justify-between rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3',
    motion,
    active ? 'border-[var(--color-oche)]' : '',
  ].join(' ');
}
