import { cn } from '@/lib/utils';

type LiquidWipeProps = {
  active: boolean;
  variant?: 'rise' | 'reveal';
  className?: string;
};

/** Reusable liquid wave overlay (session end, create success). */
export function LiquidWipe({ active, variant = 'rise', className }: LiquidWipeProps) {
  if (!active) return null;

  return (
    <div
      className={cn(
        'oche-liquid-wipe pointer-events-none fixed inset-0 z-[95]',
        variant === 'rise' ? 'oche-liquid-wipe--rise' : 'oche-liquid-wipe--reveal',
        className,
      )}
      aria-hidden
    >
      <div className="oche-liquid-wipe__wave oche-liquid-wipe__wave--back" />
      <div className="oche-liquid-wipe__wave oche-liquid-wipe__wave--front" />
    </div>
  );
}
