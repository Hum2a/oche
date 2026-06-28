import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';

/** Match history: a list of past sessions; click loads detail + plays the video. */
export function History() {
  const { data, isLoading, error } = useQuery({ queryKey: ['sessions'], queryFn: api.listSessions });
  if (isLoading) return <p className="text-[var(--color-muted)]">Loading history…</p>;
  if (error) return <p className="text-[var(--color-amber)]">Couldn’t load history.</p>;

  return (
    <ul className="grid gap-2">
      {data!.data.map((s) => (
        <li key={s.id}>
          <Link
            to={`/history/${s.id}`}
            className="flex items-center justify-between rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3 hover:border-[var(--color-oche)]"
          >
            <span className="font-medium">{s.title}</span>
            <span className="text-sm text-[var(--color-muted)]">
              {s.playerCount} players · {s.status}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
