import type { Player, ScoreEvent } from '@oche/shared';
import { useTranslation } from 'react-i18next';
import { AnimatedScore } from '@/components/AnimatedScore';
import { cn } from '@/lib/utils';

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

type ScoreTimelineProps = {
  events: ScoreEvent[];
  players: Player[];
  onVisitSelect?: (visitIndex: number, visitCount: number) => void;
};

export function ScoreTimeline({ events, players, onVisitSelect }: ScoreTimelineProps) {
  const { t } = useTranslation();
  const names = new Map(players.map((p) => [p.id, p.name]));
  const chronological = [...events].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  if (!chronological.length) return null;

  const visitCount = chronological.length;

  return (
    <section className="oche-enter-up" aria-labelledby="score-history-heading">
      <h2 id="score-history-heading" className="mb-1 text-lg font-semibold">
        {t('sessionDetail.scoreHistory')}
      </h2>
      {onVisitSelect ? (
        <p className="mb-3 text-xs text-[var(--color-muted)]">{t('sessionDetail.timelineSeekHint')}</p>
      ) : null}
      <ol className="oche-stagger grid gap-2 border-l-2 border-[var(--color-line)] pl-4">
        {chronological.map((e, index) => {
          const name = names.get(e.playerId) ?? 'Player';
          const deltaLabel = e.delta > 0 ? `+${e.delta}` : String(e.delta);
          const clickable = Boolean(onVisitSelect);

          return (
            <li
              key={e.id}
              title={t('sessionDetail.timelineTooltip', {
                name,
                delta: deltaLabel,
                score: e.newScore,
              })}
              className={cn(
                'oche-surface relative rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-2.5 before:absolute before:-left-[calc(1rem+5px)] before:top-4 before:h-2 before:w-2 before:rounded-full before:bg-[var(--color-oche)] before:transition-transform before:duration-[var(--duration-normal)] hover:before:scale-125',
                clickable &&
                  'cursor-pointer hover:border-[var(--color-oche)]/40 focus-within:border-[var(--color-oche)]/40',
              )}
            >
              {clickable ? (
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => onVisitSelect?.(index, visitCount)}
                >
                  <TimelineRow name={name} deltaLabel={deltaLabel} event={e} />
                </button>
              ) : (
                <TimelineRow name={name} deltaLabel={deltaLabel} event={e} />
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function TimelineRow({ name, deltaLabel, event }: { name: string; deltaLabel: string; event: ScoreEvent }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <span className="font-medium">
        {name}{' '}
        <span className={event.delta >= 0 ? 'text-[var(--color-oche)]' : 'text-[var(--color-amber)]'}>
          {deltaLabel}
        </span>{' '}
        <span className="text-[var(--color-muted)]">→</span>{' '}
        <AnimatedScore value={event.newScore} className="inline text-base" />
      </span>
      <time className="text-xs text-[var(--color-muted)]" dateTime={event.createdAt}>
        {formatWhen(event.createdAt)}
      </time>
    </div>
  );
}
