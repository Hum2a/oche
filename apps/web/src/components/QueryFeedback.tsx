import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

export function QueryError({
  message,
  onRetry,
  retrying,
  action,
}: {
  message: string;
  onRetry: () => void;
  retrying?: boolean;
  action?: ReactNode;
}) {
  return (
    <section
      className="oche-enter-up grid gap-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] p-6"
      role="alert"
    >
      <p className="text-[var(--color-amber)]">{message}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onRetry} disabled={retrying}>
          {retrying ? 'Retrying…' : 'Try again'}
        </Button>
        {action}
      </div>
    </section>
  );
}

export function QueryEmpty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <section className="oche-enter-up grid gap-3 rounded-lg border border-dashed border-[var(--color-line)] p-8 text-center">
      <p className="font-medium">{title}</p>
      {hint ? <p className="text-sm text-[var(--color-muted)]">{hint}</p> : null}
      {action ? <div className="mt-2 flex justify-center">{action}</div> : null}
    </section>
  );
}
