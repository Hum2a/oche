import type { SessionSummary } from '@oche/shared';
import { cn } from '@/lib/utils';

export function SessionPicker({
  sessions,
  selectedId,
  onSelect,
}: {
  sessions: SessionSummary[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div role="tablist" aria-label="Active sessions" className="mb-6 flex flex-wrap gap-2">
      {sessions.map((s) => {
        const selected = s.id === selectedId;
        return (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelect(s.id)}
            className={cn(
              'max-w-full truncate rounded-md border px-3 py-1.5 text-sm transition-colors',
              selected
                ? 'border-[var(--color-oche)] bg-[var(--color-surface)] text-[var(--color-chalk)]'
                : 'border-[var(--color-line)] text-[var(--color-muted)] hover:border-[var(--color-oche)]/50 hover:text-[var(--color-chalk)]',
            )}
          >
            {s.title}
          </button>
        );
      })}
    </div>
  );
}
