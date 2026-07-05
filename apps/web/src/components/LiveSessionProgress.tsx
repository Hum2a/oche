import type { SessionProgress } from '@/lib/session-progress';
import { formatPlayingTime } from '@/lib/session-progress';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

type LiveSessionProgressProps = {
  progress: SessionProgress;
  playerNames: Map<string, string>;
  className?: string;
};

function StatCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-lg border border-[var(--color-line)] bg-[var(--color-canvas)]/60 px-3 py-2.5',
        accent && 'border-[var(--color-oche)]/35 bg-[var(--color-oche)]/5',
      )}
    >
      <p className="text-[10px] font-medium uppercase tracking-wide text-[var(--color-muted)]">{label}</p>
      <p className={cn('score mt-0.5 text-lg leading-tight', accent && 'text-[var(--color-oche)]')}>
        {value}
      </p>
      {hint ? <p className="mt-0.5 text-xs text-[var(--color-muted)]">{hint}</p> : null}
    </div>
  );
}

/** At-a-glance live game stats - leader, visits, checkout zone, recent throws. */
export function LiveSessionProgress({ progress, playerNames, className }: LiveSessionProgressProps) {
  const { t } = useTranslation();
  const leaderName = progress.leaderId ? (playerNames.get(progress.leaderId) ?? '-') : '-';
  const leaderStat = progress.players.find((p) => p.playerId === progress.leaderId);
  const is501 = progress.gameId === '501';

  const leaderHint =
    leaderStat && is501
      ? `${leaderStat.score} left · ${leaderStat.progressPct ?? 0}% to checkout`
      : leaderStat
        ? `Score ${leaderStat.score}`
        : undefined;

  return (
    <section
      className={cn(
        'oche-enter-up mb-6 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4',
        className,
      )}
      aria-label="Live game progress"
    >
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-muted)]">
        <span className="rounded-full bg-[var(--color-canvas)] px-2 py-0.5 font-medium uppercase tracking-wide text-[var(--color-chalk)]">
          {is501 ? `${progress.startScore ?? 501} countdown` : progress.gameId.replace(/-/g, ' ')}
        </span>
        <span>{formatPlayingTime(progress.playingMs)}</span>
        <span>{progress.totalVisits} visits logged</span>
        {is501 && progress.checkoutZoneCount > 0 ? (
          <span className="text-[var(--color-oche)]">{progress.checkoutZoneCount} in checkout zone</span>
        ) : null}
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <StatCard label={t('progress.leader')} value={leaderName} hint={leaderHint} accent />
        <StatCard
          label={t('progress.visits')}
          value={String(progress.totalVisits)}
          hint={progress.totalVisits === 1 ? '1 score change' : 'Total score changes'}
        />
        <StatCard
          label={is501 ? t('progress.checkoutZone') : 'Top score'}
          value={
            is501
              ? progress.checkoutZoneCount > 0
                ? `${progress.checkoutZoneCount} player${progress.checkoutZoneCount === 1 ? '' : 's'}`
                : 'No-one yet'
              : String(Math.max(0, ...progress.players.map((p) => p.score)))
          }
          hint={is501 ? '170 or below' : 'Highest on the board'}
        />
      </div>

      {progress.recent.length > 0 ? (
        <div className="mt-4 border-t border-[var(--color-line)] pt-3">
          <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[var(--color-muted)]">
            {t('progress.recentVisits')}
          </p>
          <ul className="space-y-1.5">
            {progress.recent.map((item, i) => (
              <li
                key={`${item.at}-${i}`}
                className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
              >
                <span>
                  <span className="font-medium">{item.playerName}</span>{' '}
                  <span className="text-[var(--color-muted)]">{item.label}</span>
                </span>
                <time className="text-xs tabular-nums text-[var(--color-muted)]" dateTime={item.at}>
                  {new Date(item.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </time>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-4 border-t border-[var(--color-line)] pt-3 text-sm text-[var(--color-muted)]">
          {is501 ? t('progress.noVisits501') : t('progress.noVisitsGeneral')}
        </p>
      )}
    </section>
  );
}
