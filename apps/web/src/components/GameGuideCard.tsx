import type { GameId } from '@/content/game-guides';
import { getGameGuide } from '@/content/game-guides';
import { cn } from '@/lib/utils';

type GameGuideCardProps = {
  gameId: GameId;
  /** Open by default on live play screens. */
  defaultOpen?: boolean;
  className?: string;
};

/** Playful, collapsible rules card for the current game mode. */
export function GameGuideCard({ gameId, defaultOpen = false, className }: GameGuideCardProps) {
  const guide = getGameGuide(gameId);

  return (
    <details
      open={defaultOpen}
      className={cn(
        'oche-surface oche-enter-up group rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] open:border-[var(--color-oche)]/40',
        className,
      )}
    >
      <summary className="oche-interactive oche-press cursor-pointer list-none rounded-lg px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-[var(--color-chalk)]">
            How to play <span className="text-[var(--color-oche)]">{guide.name}</span>
          </span>
          <span className="text-xs text-[var(--color-muted)] group-open:hidden">Show guide</span>
          <span className="hidden text-xs text-[var(--color-muted)] group-open:inline">Hide guide</span>
        </span>
        <span className="mt-1 block text-sm text-[var(--color-muted)]">{guide.tagline}</span>
      </summary>

      <div className="grid gap-4 border-t border-[var(--color-line)] px-4 py-4">
        <p>
          <span className="font-semibold text-[var(--color-chalk)]">The aim: </span>
          {guide.objective}
        </p>

        <div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)]">
            Step by step
          </p>
          <ol className="oche-stagger grid list-decimal gap-2 pl-5 text-sm leading-relaxed">
            {guide.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>

        <p className="rounded-md border border-[var(--color-oche)]/25 bg-[var(--color-canvas)] px-3 py-2 text-sm">
          <span className="font-semibold text-[var(--color-oche)]">On this board: </span>
          {guide.scoringHint}
        </p>

        <p className="text-xs italic text-[var(--color-muted)]">{guide.venueTip}</p>
      </div>
    </details>
  );
}
