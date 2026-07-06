import { useTranslation } from 'react-i18next';
import { CopyToClipboardButton } from '@/components/ui/copy-to-clipboard-button';

/** Truncated session UUID with one-click copy. */
export function SessionId({ id }: { id: string }) {
  const short = `${id.slice(0, 8)}…${id.slice(-4)}`;

  return (
    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
      <span>
        Match ref:{' '}
        <code className="rounded bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[var(--color-chalk)]">
          {short}
        </code>
      </span>
      <CopyToClipboardButton text={id} aria-label={`Copy match reference ${id}`} />
    </p>
  );
}
