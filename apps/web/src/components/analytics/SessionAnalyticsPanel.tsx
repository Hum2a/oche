import type { GameId } from '@/content/game-guides';
import type { Session } from '@oche/shared';
import { useEffect, useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  computeSessionAnalytics,
  formatMomentum,
  formatTrend,
  type SessionAnalytics,
} from '@/lib/session-analytics';
import { formatPlayingTime } from '@/lib/session-progress';
import { cn } from '@/lib/utils';
import { AnalyticsCharts } from '@/components/analytics/AnalyticsCharts';
import { ChartTooltip, useChartTooltip } from '@/components/analytics/ChartTooltip';

type SessionAnalyticsPanelProps = {
  session: Session;
  gameId: GameId;
  mode: 'live' | 'final';
  /** Auto-open with a debut animation when the session just finished. */
  debut?: boolean;
  className?: string;
};

function Chevron() {
  return (
    <svg
      aria-hidden
      className="oche-collapse-chevron h-4 w-4 shrink-0 text-[var(--color-muted)]"
      viewBox="0 0 20 20"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function StatPill({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div
      className="oche-chart-stat rounded-md border border-[var(--color-line)] bg-[var(--color-canvas)]/50 px-2.5 py-1.5 text-center transition-colors hover:border-[var(--color-oche)]/30 hover:bg-[var(--color-canvas)]/80"
      title={hint}
    >
      <p className="text-[10px] uppercase tracking-wide text-[var(--color-muted)]">{label}</p>
      <p className="score text-sm text-[var(--color-chalk)]">{value}</p>
    </div>
  );
}

function AnalyticsBody({ analytics, animateKey }: { analytics: SessionAnalytics; animateKey: number }) {
  const { t } = useTranslation();
  const { tip, show, move, hide } = useChartTooltip();
  const maxVisits = Math.max(1, ...analytics.players.map((p) => p.visits));

  return (
    <div key={animateKey} className="oche-analytics-stagger space-y-4 pt-4" onMouseLeave={hide}>
      <ChartTooltip tip={tip} onDismiss={hide} />
      <blockquote className="oche-analytics-remark rounded-lg border border-[var(--color-oche)]/25 bg-[var(--color-oche)]/5 px-3 py-2.5 text-sm leading-snug">
        <p className="text-[var(--color-chalk)]">&ldquo;{analytics.remark}&rdquo;</p>
        {analytics.subRemark ? (
          <footer className="mt-1 text-xs text-[var(--color-muted)]">{analytics.subRemark}</footer>
        ) : null}
      </blockquote>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatPill
          label={t('analytics.statVisits')}
          value={String(analytics.totalVisits)}
          hint={t('analytics.statVisitsHint')}
        />
        <StatPill
          label={t('analytics.statAvgVisit')}
          value={analytics.avgVisitSize != null ? String(analytics.avgVisitSize) : '-'}
          hint={t('analytics.statAvgVisitHint')}
        />
        <StatPill
          label={t('analytics.statPace')}
          value={formatMomentum(analytics.momentum)}
          hint={t('analytics.statPaceHint')}
        />
        <StatPill
          label={t('analytics.statDuration')}
          value={formatPlayingTime(analytics.durationMs)}
          hint={t('analytics.statDurationHint')}
        />
      </div>

      <AnalyticsCharts charts={analytics.charts} animateKey={animateKey} />

      {analytics.players.some((p) => p.visits > 0) ? (
        <div>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[var(--color-muted)]">
            {t('analytics.visitsByPlayer')}
          </p>
          <ul className="space-y-2">
            {analytics.players.map((p, i) => (
              <li
                key={p.playerId}
                className="oche-analytics-bar-row oche-chart-legend-row grid cursor-default grid-cols-[5rem_1fr_2rem] items-center gap-2 rounded px-1 py-0.5 text-xs transition-colors hover:bg-[var(--color-canvas)]/50"
                style={{ ['--i' as string]: i }}
                onMouseEnter={(e) =>
                  show(
                    e,
                    p.name,
                    t('analytics.tooltipPlayerVisits', {
                      visits: p.visits,
                      pct: p.visitSharePct,
                      avg: p.avgVisit ?? '-',
                    }),
                  )
                }
                onMouseMove={move}
                onMouseLeave={hide}
              >
                <span className="truncate font-medium">{p.name}</span>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--color-line)]">
                  <div
                    className="oche-analytics-bar oche-chart-player-bar h-full rounded-full bg-[var(--color-oche)]"
                    style={{ width: `${Math.round((p.visits / maxVisits) * 100)}%` }}
                  />
                </div>
                <span className="tabular-nums text-[var(--color-muted)]">{p.visits}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {analytics.players.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-[var(--color-line)]">
          <table className="w-full min-w-[20rem] text-left text-xs">
            <thead className="border-b border-[var(--color-line)] bg-[var(--color-canvas)]/40 text-[10px] uppercase tracking-wide text-[var(--color-muted)]">
              <tr>
                <th className="px-3 py-2 font-medium">{t('analytics.tablePlayer')}</th>
                <th className="px-3 py-2 font-medium">{t('analytics.tableVisits')}</th>
                <th className="px-3 py-2 font-medium">{t('analytics.tableAvg')}</th>
                <th className="px-3 py-2 font-medium">{t('analytics.tableBest')}</th>
                <th className="px-3 py-2 font-medium">{t('analytics.tableTrend')}</th>
              </tr>
            </thead>
            <tbody>
              {analytics.players.map((p) => (
                <tr
                  key={p.playerId}
                  className="oche-chart-table-row border-b border-[var(--color-line)] last:border-0 transition-colors hover:bg-[var(--color-canvas)]/40"
                  title={t('analytics.tooltipPlayerRow', {
                    visits: p.visits,
                    best: p.bestVisit ?? '-',
                    trend: formatTrend(p.trend),
                  })}
                >
                  <td className="px-3 py-2 font-medium">{p.name}</td>
                  <td className="px-3 py-2 tabular-nums">{p.visits}</td>
                  <td className="px-3 py-2 tabular-nums">{p.avgVisit ?? '-'}</td>
                  <td className="px-3 py-2 tabular-nums">{p.bestVisit ?? '-'}</td>
                  <td className="px-3 py-2 text-[var(--color-muted)]">{formatTrend(p.trend)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {analytics.mode === 'final' && analytics.winnerName ? (
        <p className="text-center text-xs text-[var(--color-oche)]">
          {t('analytics.finalResult', { name: analytics.winnerName })}
        </p>
      ) : null}
    </div>
  );
}

/** Toggleable live / final analytics - sits at the foot of the scoreboard. */
export function SessionAnalyticsPanel({
  session,
  gameId,
  mode,
  debut = false,
  className,
}: SessionAnalyticsPanelProps) {
  const { t } = useTranslation();
  const contentId = useId();
  const storageKey = `oche-analytics-open-${session.id}-${mode}`;
  const [open, setOpen] = useState(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored != null) return stored === 'true';
    } catch {
      /* ignore */
    }
    return false;
  });
  const [animateKey, setAnimateKey] = useState(0);

  const analytics = useMemo(() => computeSessionAnalytics(session, gameId, mode), [session, gameId, mode]);

  useEffect(() => {
    if (!debut) return;
    setOpen(true);
    setAnimateKey((k) => k + 1);
  }, [debut]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, String(open));
    } catch {
      /* ignore */
    }
  }, [open, storageKey]);

  const toggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) setAnimateKey((k) => k + 1);
      return next;
    });
  };

  const title = mode === 'final' ? t('analytics.finalTitle') : t('analytics.liveTitle');
  const hint = mode === 'final' ? t('analytics.finalHint') : t('analytics.liveHint');

  return (
    <section
      data-open={open ? 'true' : 'false'}
      className={cn(
        'oche-analytics oche-surface group rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)]',
        open && 'oche-analytics-open',
        debut && open && 'oche-analytics-debut',
        className,
      )}
      aria-label={title}
    >
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={toggle}
      >
        <span>
          <span className="block text-sm font-medium text-[var(--color-chalk)]">{title}</span>
          <span className="text-xs text-[var(--color-muted)]">{hint}</span>
        </span>
        <Chevron />
      </button>

      <div className="oche-collapse px-4 pb-4 pt-0" data-open={open ? 'true' : 'false'}>
        <div className="oche-collapse__inner">
          <div id={contentId} className="oche-collapse__body">
            <AnalyticsBody analytics={analytics} animateKey={animateKey} />
          </div>
        </div>
      </div>
    </section>
  );
}
