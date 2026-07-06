import type { ScoreBounds } from '@/lib/score-bounds';
import { parseScoreInput } from '@/lib/score-bounds';
import { cn } from '@/lib/utils';
import { useEffect, useId, useRef, useState } from 'react';
import { AnimatedScore } from '@/components/AnimatedScore';
import { Button } from '@/components/ui/button';

type ScoreEditorProps = {
  playerName: string;
  score: number;
  bounds: ScoreBounds;
  onSave: (score: number) => void | Promise<void>;
  className?: string;
  disabled?: boolean;
};

function PencilIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M11.333 2a1.414 1.414 0 0 1 2 2L5.333 12l-2.666.667.667-2.666L11.333 2Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Live score display with optional manual overwrite via inline edit. */
export function ScoreEditor({ playerName, score, bounds, onSave, className, disabled }: ScoreEditorProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(score));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const errorId = `${inputId}-error`;

  useEffect(() => {
    if (!editing) return;
    setDraft(String(score));
    setError(null);
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [editing, score]);

  function cancel() {
    setEditing(false);
    setError(null);
    setDraft(String(score));
  }

  async function submit() {
    const parsed = parseScoreInput(draft, bounds);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    if (parsed.value === score) {
      cancel();
      return;
    }
    setSaving(true);
    try {
      await onSave(parsed.value);
      setEditing(false);
      setError(null);
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <span className={cn('flex flex-wrap items-center justify-end gap-2', className)}>
        <input
          ref={inputRef}
          id={inputId}
          type="number"
          inputMode="numeric"
          min={bounds.min}
          max={bounds.max}
          step={1}
          value={draft}
          disabled={saving}
          aria-label={`${playerName} score`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'oche-interactive w-20 rounded-md border bg-[var(--color-canvas)] px-2 py-1 text-center text-2xl tabular-nums',
            error
              ? 'border-[var(--color-amber)]'
              : 'border-[var(--color-line)] focus:border-[var(--color-oche)]/50',
          )}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submit();
            if (e.key === 'Escape') cancel();
          }}
        />
        <Button type="button" size="sm" disabled={saving} onClick={() => void submit()}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={saving} onClick={cancel}>
          Cancel
        </Button>
        {error ? (
          <span id={errorId} className="w-full text-right text-xs text-[var(--color-amber)]" role="alert">
            {error}
          </span>
        ) : null}
      </span>
    );
  }

  return (
    <span className={cn('flex items-center gap-1', className)}>
      <AnimatedScore value={score} className="min-w-14 text-3xl" aria-label={`${playerName} score`} />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0 text-[var(--color-muted)] opacity-0 transition-opacity hover:bg-transparent hover:text-[var(--color-chalk)] focus-visible:opacity-100 group-hover/score:opacity-100 group-focus-within/score:opacity-100"
        aria-label={`Edit ${playerName} score`}
        title={`Edit ${playerName} score`}
        disabled={disabled}
        onClick={() => setEditing(true)}
      >
        <PencilIcon className="h-3.5 w-3.5" />
      </Button>
    </span>
  );
}
