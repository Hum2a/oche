import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';

function formatWhen(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Match history: paginated list; each row links to detail + video. */
export function History() {
  const { data, isLoading, error } = useQuery({ queryKey: ['sessions'], queryFn: api.listSessions });

  if (isLoading) return <p className="text-[var(--color-muted)]">Loading history…</p>;
  if (error) return <p className="text-[var(--color-amber)]">Couldn’t load history.</p>;
  if (!data?.data.length) return <p className="text-[var(--color-muted)]">No completed sessions yet.</p>;

  return (
    <ul className="grid gap-2">
      {data.data.map((s) => (
        <li key={s.id}>
          <Link
            to={`/history/${s.id}`}
            className="flex items-center gap-4 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3 hover:border-[var(--color-oche)]"
          >
            {s.videoPoster ? (
              <img
                src={s.videoPoster}
                alt=""
                width={80}
                height={45}
                loading="lazy"
                decoding="async"
                className="aspect-video h-11 w-20 shrink-0 rounded object-cover bg-[var(--color-line)]"
              />
            ) : (
              <span
                aria-hidden
                className="flex aspect-video h-11 w-20 shrink-0 items-center justify-center rounded bg-[var(--color-line)] text-xs text-[var(--color-muted)]"
              >
                No video
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{s.title}</span>
              <span className="text-sm text-[var(--color-muted)]">
                {formatWhen(s.createdAt)} · {s.playerCount} players · {s.status}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
