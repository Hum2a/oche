import { useEffect, useState } from 'react';
import type { MilestoneHit } from '@/lib/motion-effects';
import { cn } from '@/lib/utils';

type MilestoneBannerProps = {
  milestone: MilestoneHit | null;
  onDismiss?: () => void;
};

export function MilestoneBanner({ milestone, onDismiss }: MilestoneBannerProps) {
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState<MilestoneHit | null>(null);

  useEffect(() => {
    if (!milestone) return;
    setCurrent(milestone);
    setVisible(true);
    const t = window.setTimeout(() => {
      setVisible(false);
      onDismiss?.();
    }, 2200);
    return () => window.clearTimeout(t);
  }, [milestone, onDismiss]);

  if (!current) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'oche-milestone pointer-events-none fixed inset-x-0 top-16 z-[85] flex justify-center px-4',
        visible ? 'oche-milestone--in' : 'oche-milestone--out',
      )}
    >
      <div className="oche-milestone__inner score rounded-xl px-6 py-3 text-2xl tracking-wide text-black sm:text-3xl">
        {current.label}
      </div>
    </div>
  );
}
