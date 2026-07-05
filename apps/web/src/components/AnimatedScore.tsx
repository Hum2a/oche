import NumberFlow from '@number-flow/react';
import { cn } from '@/lib/utils';

const OCHE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

type AnimatedScoreProps = {
  value: number;
  className?: string;
  'aria-label'?: string;
};

/** Odometer-style score with digit scroll - uses @number-flow/react (respects reduced motion). */
export function AnimatedScore({ value, className, 'aria-label': ariaLabel }: AnimatedScoreProps) {
  return (
    <span
      className={cn('score inline-flex min-w-[1.5ch] justify-end tabular-nums', className)}
      aria-label={ariaLabel}
    >
      <NumberFlow
        value={value}
        respectMotionPreference
        transformTiming={{ duration: 420, easing: OCHE_EASE }}
        spinTiming={{ duration: 420, easing: OCHE_EASE }}
        opacityTiming={{ duration: 280, easing: OCHE_EASE }}
      />
    </span>
  );
}
