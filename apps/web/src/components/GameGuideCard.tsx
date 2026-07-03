import { useId, useState } from 'react';
import type { GameId } from '@/content/game-guides';
import { getGameGuide } from '@/content/game-guides';
import { cn } from '@/lib/utils';

type GameGuideCardProps = {
  gameId: GameId;
  /** Open by default on live play screens. */
  defaultOpen?: boolean;
  className?: string;
};

function GuideChevron() {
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

/** Playful, collapsible rules card for the current game mode. */
export function GameGuideCard({ gameId, defaultOpen = false, className }: GameGuideCardProps) {
  const guide = getGameGuide(gameId);
  const contentId = useId();
  const [open, setOpen] = useState(defaultOpen);
  const [staggerKey, setStaggerKey] = useState(0);

  const toggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) setStaggerKey((key) => key + 1);
      return next;
    });
  };

  return (
    <section
      data-open={open ? 'true' : 'false'}
      className={cn(
        'oche-guide oche-surface oche-enter-up group rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)]',
        open && 'oche-guide-open',
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={toggle}
        className="oche-interactive oche-press w-full cursor-pointer rounded-lg px-4 py-3 text-left"
      >
        <span className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-[var(--color-chalk)]">
            How to play <span className="text-[var(--color-oche)]">{guide.name}</span>
          </span>
          <span className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
            <span>{open ? 'Hide guide' : 'Show guide'}</span>
            <GuideChevron />
          </span>
        </span>
        <span className="mt-1 block text-sm text-[var(--color-muted)]">{guide.tagline}</span>
      </button>

      <div className="oche-collapse" data-open={open ? 'true' : 'false'}>
        <div className="oche-collapse__inner">
          <div id={contentId} className="oche-collapse__body">
            <div
              key={staggerKey}
              className="oche-stagger grid gap-4 border-t border-[var(--color-line)] px-4 py-4"
            >
              <p>
                <span className="font-semibold text-[var(--color-chalk)]">The aim: </span>
                {guide.objective}
              </p>

              <div>
                <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                  Step by step
                </p>
                <ol className="grid list-decimal gap-2 pl-5 text-sm leading-relaxed">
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
          </div>
        </div>
      </div>
    </section>
  );
}
