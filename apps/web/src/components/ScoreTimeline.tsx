import type { Player, ScoreEvent } from '@oche/shared';

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ScoreTimeline({ events, players }: { events: ScoreEvent[]; players: Player[] }) {
  const names = new Map(players.map((p) => [p.id, p.name]));
  if (!events.length) return null;

  return (
    <section aria-labelledby="score-history-heading">
      <h2 id="score-history-heading" className="mb-3 text-lg font-semibold">
        Score history
      </h2>
      <ol className="grid gap-2 border-l-2 border-[var(--color-line)] pl-4">
        {events.map((e) => {
          const name = names.get(e.playerId) ?? 'Player';
          const deltaLabel = e.delta > 0 ? `+${e.delta}` : String(e.delta);
          return (
            <li
              key={e.id}
              className="relative rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-2.5 before:absolute before:-left-[calc(1rem+5px)] before:top-4 before:h-2 before:w-2 before:rounded-full before:bg-[var(--color-oche)]"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">
                  {name}{' '}
                  <span className={e.delta >= 0 ? 'text-[var(--color-oche)]' : 'text-[var(--color-amber)]'}>
                    {deltaLabel}
                  </span>{' '}
                  <span className="text-[var(--color-muted)]">→</span>{' '}
                  <span className="score">{e.newScore}</span>
                </span>
                <time className="text-xs text-[var(--color-muted)]" dateTime={e.createdAt}>
                  {formatWhen(e.createdAt)}
                </time>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
