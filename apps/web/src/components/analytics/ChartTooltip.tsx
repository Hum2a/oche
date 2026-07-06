import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export type ChartTooltipState = {
  x: number;
  y: number;
  title: string;
  detail?: string;
} | null;

export function useChartTooltip() {
  const [tip, setTip] = useState<ChartTooltipState>(null);

  const show = useCallback((e: React.MouseEvent, title: string, detail?: string) => {
    setTip({ x: e.clientX, y: e.clientY, title, detail });
  }, []);

  const move = useCallback((e: React.MouseEvent) => {
    setTip((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
  }, []);

  const hide = useCallback(() => setTip(null), []);

  return { tip, show, move, hide };
}

/** Floating tooltip for SVG chart hover targets (portal to body). */
export function ChartTooltip({
  tip,
  onDismiss,
}: {
  tip: ChartTooltipState;
  onDismiss?: () => void;
}) {
  useEffect(() => {
    if (!tip || !onDismiss) return;
    const onScroll = () => onDismiss();
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, [tip, onDismiss]);

  if (!tip) return null;

  const pad = 12;
  const maxW = 220;
  const left = Math.min(tip.x + pad, window.innerWidth - maxW - pad);
  const top = Math.max(pad, tip.y - pad);

  return createPortal(
    <div
      className="oche-chart-tooltip pointer-events-none fixed z-[200] max-w-[220px] rounded-md border border-[var(--color-line)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs shadow-lg shadow-black/40"
      style={{ left, top, transform: 'translateY(-100%)' }}
      role="tooltip"
    >
      <p className="font-medium text-[var(--color-chalk)]">{tip.title}</p>
      {tip.detail ? <p className="mt-0.5 text-[var(--color-muted)]">{tip.detail}</p> : null}
    </div>,
    document.body,
  );
}
