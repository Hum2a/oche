import { useState } from 'react';

/** Truncated session UUID with one-click copy. */
export function SessionId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const short = `${id.slice(0, 8)}…${id.slice(-4)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
      <span>
        Match ref:{' '}
        <code className="rounded bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[var(--color-chalk)]">
          {short}
        </code>
      </span>
      <button
        type="button"
        onClick={copy}
        className="oche-press oche-interactive rounded border border-[var(--color-line)] px-2 py-0.5 text-[10px] uppercase tracking-wide hover:border-[var(--color-oche)] active:border-[var(--color-oche)]"
        aria-label={`Copy match reference ${id}`}
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </p>
  );
}
