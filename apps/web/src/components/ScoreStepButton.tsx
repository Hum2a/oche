import { cn } from '@/lib/utils';

type ScoreStepButtonProps = {
  direction: 'up' | 'down';
  label: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
};

/** +/- score control with accent press feedback. */
export function ScoreStepButton({ direction, label, onClick }: ScoreStepButtonProps) {
  const up = direction === 'up';
  return (
    <button
      type="button"
      className={cn(
        'oche-press oche-interactive flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-base font-semibold leading-none',
        up
          ? 'oche-press-accent bg-[var(--color-oche)] text-black shadow-sm hover:brightness-105 hover:shadow-[0_2px_10px_color-mix(in_srgb,var(--color-oche)_40%,transparent)]'
          : 'bg-[var(--color-line)] text-[var(--color-chalk)] hover:bg-[var(--color-line)]/80',
      )}
      aria-label={label}
      onClick={onClick}
    >
      {up ? '+' : '−'}
    </button>
  );
}
