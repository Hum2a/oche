import type { Session } from '@oche/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useLiveSession } from '@/hooks/useLiveSession';
import { api } from '@/lib/api';

/** Primary screen: the most recent active session with editable, live scores. */
export function Overview() {
  const { data, isLoading, error } = useQuery({ queryKey: ['sessions'], queryFn: api.listSessions });
  const firstActive = data?.data.find((s) => s.status === 'active') ?? data?.data[0];

  if (isLoading) return <p className="text-[var(--color-muted)]">Loading sessions…</p>;
  if (error)
    return <p className="text-[var(--color-amber)]">Couldn’t load sessions. Check the API is running.</p>;
  if (!firstActive)
    return <p className="text-[var(--color-muted)]">No sessions yet. Create one to get started.</p>;

  return <SessionPanel id={firstActive.id} />;
}

function SessionPanel({ id }: { id: string }) {
  const qc = useQueryClient();
  const { data: session } = useQuery({ queryKey: ['session', id], queryFn: () => api.getSession(id) });
  const [pulse, setPulse] = useState<string | null>(null);

  useLiveSession(id, (m) => {
    if (m.type === 'score') {
      setPulse(m.playerId);
      qc.invalidateQueries({ queryKey: ['session', id] });
    }
  });
  useEffect(() => {
    if (!pulse) return;
    const t = setTimeout(() => setPulse(null), 600);
    return () => clearTimeout(t);
  }, [pulse]);

  async function bump(playerId: string, delta: number, current: Session) {
    // optimistic
    qc.setQueryData<Session>(['session', id], {
      ...current,
      players: current.players.map((p) => (p.id === playerId ? { ...p, score: p.score + delta } : p)),
    });
    try {
      await api.patchScores(id, [{ playerId, delta }]);
    } catch {
      qc.invalidateQueries({ queryKey: ['session', id] });
    }
  }

  if (!session) return null;
  return (
    <section>
      <div className="mb-6 flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">{session.title}</h1>
        <span className="rounded-full bg-[var(--color-surface)] px-3 py-1 text-xs uppercase tracking-wide text-[var(--color-muted)]">
          {session.status}
        </span>
      </div>
      <ul className="grid gap-3" aria-live="polite">
        {session.players.map((p) => (
          <li key={p.id} className={cnPulse(pulse === p.id)}>
            <span className="font-medium">{p.name}</span>
            <span className="flex items-center gap-3">
              <button
                className="h-8 w-8 rounded-md bg-[var(--color-line)]"
                aria-label={`Decrease ${p.name}`}
                onClick={() => bump(p.id, -1, session)}
              >
                −
              </button>
              <span className="score min-w-14 text-right text-3xl">{p.score}</span>
              <button
                className="h-8 w-8 rounded-md bg-[var(--color-oche) ] text-black"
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
  return [
    'flex items-center justify-between rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3 transition-colors',
    active ? 'border-[var(--color-oche)]' : '',
  ].join(' ');
}
