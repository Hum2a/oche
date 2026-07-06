import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChartTooltip, useChartTooltip } from '@/components/analytics/ChartTooltip';
import {
  DEFAULT_CHART_PAD,
  pathLengthFromPoints,
  pieArcs,
  seriesLinePath,
  scaleLinear,
  type LineSeries,
  type PieSlice,
  type VisitBar,
} from '@/lib/analytics-charts';
import type { SessionCharts } from '@/lib/session-analytics';

const LINE_W = 320;
const LINE_H = 140;
const PIE_SIZE = 120;
const BAR_W = 280;
const BAR_H = 120;

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-[var(--color-line)] bg-[var(--color-canvas)]/35 p-3">
      <p className="text-[10px] font-medium uppercase tracking-wide text-[var(--color-muted)]">{title}</p>
      {subtitle ? (
        <p className="mb-2 text-[10px] text-[var(--color-muted)]/80">{subtitle}</p>
      ) : (
        <div className="mb-2" />
      )}
      {children}
    </div>
  );
}

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-28 items-center justify-center rounded-md border border-dashed border-[var(--color-line)] text-xs text-[var(--color-muted)]">
      {message}
    </div>
  );
}

function ScoreRaceChart({
  series,
  label,
  animateKey,
  emptyMessage,
}: {
  series: LineSeries[];
  label: string;
  animateKey: number;
  emptyMessage: string;
}) {
  const { t } = useTranslation();
  const { tip, show, move, hide } = useChartTooltip();
  const active = series.filter((s) => s.points.length > 1);
  if (!active.length) return <ChartEmpty message={emptyMessage} />;

  const pad = DEFAULT_CHART_PAD;
  const allVisits = active.flatMap((s) => s.points.map((p) => p.visit));
  const allValues = active.flatMap((s) => s.points.map((p) => p.value));
  const xMax = Math.max(...allVisits, 1);
  const yMin = Math.min(...allValues);
  const yMax = Math.max(...allValues, yMin + 1);
  const xScale = scaleLinear([0, xMax], [pad.left, LINE_W - pad.right]);
  const yScale = scaleLinear([yMin, yMax], [LINE_H - pad.bottom, pad.top]);

  const yTicks = [yMax, Math.round((yMax + yMin) / 2), yMin];
  const xTicks = Array.from({ length: xMax + 1 }, (_, i) => i);

  return (
    <figure key={`line-${animateKey}`} className="relative" onMouseLeave={hide}>
      <ChartTooltip tip={tip} onDismiss={hide} />
      <svg
        viewBox={`0 0 ${LINE_W} ${LINE_H}`}
        className="oche-analytics-svg w-full"
        role="img"
        aria-label={`${label} over visits`}
      >
        {yTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={pad.left}
              x2={LINE_W - pad.right}
              y1={yScale(tick)}
              y2={yScale(tick)}
              className="stroke-[var(--color-line)]"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            <text
              x={pad.left - 6}
              y={yScale(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              className="fill-[var(--color-muted)] text-[9px]"
            >
              {tick}
            </text>
          </g>
        ))}

        {xTicks.map((tick) => (
          <text
            key={tick}
            x={xScale(tick)}
            y={LINE_H - 8}
            textAnchor="middle"
            className="fill-[var(--color-muted)] text-[9px]"
          >
            {tick}
          </text>
        ))}

        {active.map((s, i) => {
          const pathD = seriesLinePath(s.points, xScale, yScale);
          const len = pathLengthFromPoints(s.points, xScale, yScale);

          return (
            <g key={s.playerId}>
              <path
                d={pathD}
                fill="none"
                stroke={s.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="oche-analytics-line oche-chart-line"
                style={
                  {
                    ['--line-i' as string]: i,
                    ['--line-len' as string]: len,
                    strokeDasharray: len,
                  } as CSSProperties
                }
              />
              {s.points.map((p) => {
                if (p.visit === 0) return null;
                const cx = xScale(p.visit);
                const cy = yScale(p.value);
                return (
                  <g
                    key={`${s.playerId}-${p.visit}`}
                    className="oche-chart-hit"
                    onMouseEnter={(e) =>
                      show(
                        e,
                        s.name,
                        t('analytics.tooltipRacePoint', {
                          visit: p.visit,
                          value: p.value,
                          label,
                        }),
                      )
                    }
                    onMouseMove={move}
                    onMouseLeave={hide}
                  >
                    <circle cx={cx} cy={cy} r="10" fill="transparent" className="cursor-pointer" />
                    <circle
                      cx={cx}
                      cy={cy}
                      r="3.5"
                      fill={s.color}
                      className="oche-analytics-dot oche-chart-dot"
                      style={{ ['--line-i' as string]: i }}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">{label}</figcaption>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
        {active.map((s) => (
          <li key={s.playerId} className="flex items-center gap-1.5 text-[10px] text-[var(--color-muted)]">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} aria-hidden />
            {s.name}
          </li>
        ))}
      </ul>
    </figure>
  );
}

function VisitSharePie({
  slices,
  animateKey,
  emptyMessage,
}: {
  slices: PieSlice[];
  animateKey: number;
  emptyMessage: string;
}) {
  const { t } = useTranslation();
  const { tip, show, move, hide } = useChartTooltip();
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const active = slices.filter((s) => s.value > 0);
  const arcs = useMemo(() => pieArcs(active, PIE_SIZE / 2, PIE_SIZE / 2, PIE_SIZE / 2 - 4), [active]);

  if (!active.length) return <ChartEmpty message={emptyMessage} />;

  const revealSlice = (e: React.MouseEvent, slice: PieSlice) => {
    setHighlightId(slice.playerId);
    show(
      e,
      slice.name,
      t('analytics.tooltipVisitShare', { visits: slice.value, pct: slice.pct }),
    );
  };

  return (
    <figure
      key={`pie-${animateKey}`}
      className="relative flex flex-col items-center gap-3 sm:flex-row sm:items-start"
      onMouseLeave={() => {
        hide();
        setHighlightId(null);
      }}
    >
      <ChartTooltip tip={tip} onDismiss={hide} />
      <svg
        viewBox={`0 0 ${PIE_SIZE} ${PIE_SIZE}`}
        className="oche-analytics-svg h-[7.5rem] w-[7.5rem] shrink-0"
        role="img"
        aria-label="Visit share by player"
      >
        {arcs.map((arc, i) => {
          const slice = active.find((s) => s.playerId === arc.playerId);
          return (
          <path
            key={arc.playerId}
            d={arc.d}
            fill={arc.color}
            className="oche-analytics-pie-slice oche-chart-pie-slice"
            data-dimmed={highlightId != null && highlightId !== arc.playerId ? 'true' : undefined}
            data-hovered={highlightId === arc.playerId ? 'true' : undefined}
            style={{ ['--slice-i' as string]: i }}
            onMouseEnter={(e) => slice && revealSlice(e, slice)}
            onMouseMove={move}
            onMouseLeave={() => setHighlightId(null)}
          />
          );
        })}
        <circle
          cx={PIE_SIZE / 2}
          cy={PIE_SIZE / 2}
          r={PIE_SIZE / 2 - 28}
          className="fill-[var(--color-surface)] pointer-events-none"
        />
        <text
          x={PIE_SIZE / 2}
          y={PIE_SIZE / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-[var(--color-chalk)] text-[11px] font-medium pointer-events-none"
        >
          {active.reduce((s, v) => s + v.value, 0)}
        </text>
        <text
          x={PIE_SIZE / 2}
          y={PIE_SIZE / 2 + 12}
          textAnchor="middle"
          className="fill-[var(--color-muted)] text-[8px] pointer-events-none"
        >
          visits
        </text>
      </svg>
      <ul className="min-w-0 flex-1 space-y-1.5 text-xs">
        {active.map((s) => (
          <li
            key={s.playerId}
            className="oche-chart-legend-row flex cursor-default items-center justify-between gap-2 rounded px-1 py-0.5 transition-colors hover:bg-[var(--color-canvas)]/60"
            data-hovered={highlightId === s.playerId ? 'true' : undefined}
            onMouseEnter={(e) => revealSlice(e, s)}
            onMouseMove={move}
            onMouseLeave={() => setHighlightId(null)}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 shrink-0 rounded-sm transition-transform"
                style={{ background: s.color }}
                aria-hidden
              />
              <span className="truncate">{s.name}</span>
            </span>
            <span className="tabular-nums text-[var(--color-muted)]">{s.pct}%</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function VisitSizeBars({
  bars,
  animateKey,
  emptyMessage,
  caption,
}: {
  bars: VisitBar[];
  animateKey: number;
  emptyMessage: string;
  caption: string;
}) {
  const { t } = useTranslation();
  const { tip, show, move, hide } = useChartTooltip();
  const [highlightIndex, setHighlightIndex] = useState<number | null>(null);

  if (!bars.length) return <ChartEmpty message={emptyMessage} />;

  const pad = { top: 8, right: 8, bottom: 22, left: 8 };
  const maxPts = Math.max(...bars.map((b) => b.points), 1);
  const slot = (BAR_W - pad.left - pad.right) / bars.length;
  const barW = Math.min(22, slot * 0.65);

  return (
    <figure key={`bars-${animateKey}`} className="relative" onMouseLeave={hide}>
      <ChartTooltip tip={tip} onDismiss={hide} />
      <svg
        viewBox={`0 0 ${BAR_W} ${BAR_H}`}
        className="oche-analytics-svg w-full"
        role="img"
        aria-label="Points per visit"
      >
        {bars.map((bar, i) => {
          const h = ((BAR_H - pad.top - pad.bottom) * bar.points) / maxPts;
          const x = pad.left + i * slot + (slot - barW) / 2;
          const y = BAR_H - pad.bottom - h;

          return (
            <g
              key={`${bar.visit}-${bar.playerId}`}
              className="oche-chart-hit cursor-pointer"
              onMouseEnter={(e) => {
                setHighlightIndex(i);
                show(
                  e,
                  bar.playerName,
                  t('analytics.tooltipVisitBar', { visit: bar.visit, points: bar.points }),
                );
              }}
              onMouseMove={move}
              onMouseLeave={() => setHighlightIndex(null)}
            >
              <rect
                x={x - (slot - barW) / 2}
                y={pad.top}
                width={slot}
                height={BAR_H - pad.top - pad.bottom}
                fill="transparent"
              />
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx="2"
                fill={bar.color}
                className="oche-analytics-col-fill oche-chart-bar"
                data-dimmed={highlightIndex != null && highlightIndex !== i ? 'true' : undefined}
                data-hovered={highlightIndex === i ? 'true' : undefined}
                style={{ ['--col-i' as string]: i }}
              />
              <text
                x={x + barW / 2}
                y={BAR_H - 6}
                textAnchor="middle"
                className="fill-[var(--color-muted)] text-[8px] pointer-events-none"
              >
                {bar.visit}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-center text-[10px] text-[var(--color-muted)]">{caption}</figcaption>
    </figure>
  );
}

type AnalyticsChartsProps = {
  charts: SessionCharts;
  animateKey: number;
};

/** Line, pie, and column charts derived from session score events. */
export function AnalyticsCharts({ charts, animateKey }: AnalyticsChartsProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <ChartCard title={t('analytics.scoreRace')} subtitle={charts.scoreRaceLabel}>
        <ScoreRaceChart
          series={charts.scoreRace}
          label={charts.scoreRaceLabel}
          animateKey={animateKey}
          emptyMessage={t('analytics.lineEmpty')}
        />
      </ChartCard>

      <div className="grid gap-3 sm:grid-cols-2">
        <ChartCard title={t('analytics.visitShare')} subtitle={t('analytics.visitShareSub')}>
          <VisitSharePie
            slices={charts.visitShare}
            animateKey={animateKey}
            emptyMessage={t('analytics.pieEmpty')}
          />
        </ChartCard>
        <ChartCard title={t('analytics.visitSizes')} subtitle={t('analytics.visitSizesSub')}>
          <VisitSizeBars
            bars={charts.visitBars}
            animateKey={animateKey}
            emptyMessage={t('analytics.barsEmpty')}
            caption={t('analytics.visitSizesCaption')}
          />
        </ChartCard>
      </div>
    </div>
  );
}
