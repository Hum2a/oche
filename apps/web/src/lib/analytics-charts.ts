/** Pure helpers for SVG analytics charts - no chart library dependency. */

export const PLAYER_CHART_COLORS = [
  'var(--color-oche)',
  'var(--color-amber)',
  '#6eb5ff',
  '#e879f9',
  '#fb7185',
] as const;

export type LineSeriesPoint = { visit: number; value: number };

export type LineSeries = {
  playerId: string;
  name: string;
  color: string;
  points: LineSeriesPoint[];
};

export type VisitBar = {
  visit: number;
  playerName: string;
  playerId: string;
  points: number;
  color: string;
};

export type PieSlice = {
  playerId: string;
  name: string;
  pct: number;
  value: number;
  color: string;
};

export type ChartPadding = { top: number; right: number; bottom: number; left: number };

export const DEFAULT_CHART_PAD: ChartPadding = { top: 12, right: 12, bottom: 28, left: 36 };

export function playerColor(index: number): string {
  return PLAYER_CHART_COLORS[index % PLAYER_CHART_COLORS.length]!;
}

export function scaleLinear(domain: [number, number], range: [number, number]) {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  return (value: number) => r0 + ((value - d0) / span) * (r1 - r0);
}

export function linePath(
  points: LineSeriesPoint[],
  width: number,
  height: number,
  pad: ChartPadding = DEFAULT_CHART_PAD,
): string {
  if (points.length < 2) return '';

  const xs = points.map((p) => p.visit);
  const ys = points.map((p) => p.value);
  const xScale = scaleLinear([Math.min(...xs), Math.max(...xs) || 1], [pad.left, width - pad.right]);
  const yScale = scaleLinear([Math.min(...ys), Math.max(...ys) || 1], [height - pad.bottom, pad.top]);

  return points
    .map((p, i) => {
      const cmd = i === 0 ? 'M' : 'L';
      return `${cmd}${xScale(p.visit).toFixed(2)},${yScale(p.value).toFixed(2)}`;
    })
    .join(' ');
}

export function pathLengthFromPoints(
  points: LineSeriesPoint[],
  xScale: (value: number) => number,
  yScale: (value: number) => number,
): number {
  if (points.length < 2) return 0;
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = xScale(points[i]!.visit) - xScale(points[i - 1]!.visit);
    const dy = yScale(points[i]!.value) - yScale(points[i - 1]!.value);
    len += Math.hypot(dx, dy);
  }
  return Math.max(1, len);
}

export function seriesLinePath(
  points: LineSeriesPoint[],
  xScale: (value: number) => number,
  yScale: (value: number) => number,
): string {
  if (points.length < 2) return '';
  return points
    .map((p, idx) => {
      const cmd = idx === 0 ? 'M' : 'L';
      return `${cmd}${xScale(p.visit).toFixed(2)},${yScale(p.value).toFixed(2)}`;
    })
    .join(' ');
}

export function polylinePoints(
  points: LineSeriesPoint[],
  width: number,
  height: number,
  pad: ChartPadding = DEFAULT_CHART_PAD,
): string {
  if (!points.length) return '';

  const xs = points.map((p) => p.visit);
  const ys = points.map((p) => p.value);
  const xMax = Math.max(...xs, 1);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys, yMin + 1);
  const xScale = scaleLinear([0, xMax], [pad.left, width - pad.right]);
  const yScale = scaleLinear([yMin, yMax], [height - pad.bottom, pad.top]);

  return points.map((p) => `${xScale(p.visit).toFixed(2)},${yScale(p.value).toFixed(2)}`).join(' ');
}

export type PieArc = { d: string; color: string; pct: number; name: string; playerId: string };

export function pieArcs(
  slices: PieSlice[],
  cx: number,
  cy: number,
  r: number,
): PieArc[] {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  if (total <= 0) return [];

  let angle = -Math.PI / 2;
  return slices
    .filter((s) => s.value > 0)
    .map((slice) => {
      const sweep = (slice.value / total) * Math.PI * 2;
      const start = angle;
      const end = angle + sweep;
      angle = end;

      const x1 = cx + r * Math.cos(start);
      const y1 = cy + r * Math.sin(start);
      const x2 = cx + r * Math.cos(end);
      const y2 = cy + r * Math.sin(end);
      const large = sweep > Math.PI ? 1 : 0;

      return {
        d: `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`,
        color: slice.color,
        pct: slice.pct,
        name: slice.name,
        playerId: slice.playerId,
      };
    });
}

export function estimatePathLength(path: string): number {
  return Math.max(120, path.replace(/[^MLA-Z]/gi, '').length * 8);
}
