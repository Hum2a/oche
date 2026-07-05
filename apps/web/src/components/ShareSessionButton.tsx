import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMotionBurst } from '@/components/motion/MotionBurstContext';

type ShareSessionButtonProps = {
  sessionId: string;
};

/** Copy a deep link that opens this live session on another device. */
export function ShareSessionButton({ sessionId }: ShareSessionButtonProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const { spawnBurst } = useMotionBurst();

  async function share(e: React.MouseEvent<HTMLButtonElement>) {
    const url = `${window.location.origin}/?session=${sessionId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      spawnBurst(e.clientX, e.clientY, 'bubble');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className={`oche-press oche-interactive rounded border border-[var(--color-line)] px-2 py-0.5 text-[10px] uppercase tracking-wide hover:border-[var(--color-oche)] active:border-[var(--color-oche)] ${copied ? 'oche-copy-pop border-[var(--color-oche)] text-[var(--color-oche)]' : 'text-[var(--color-muted)]'}`}
      aria-label={t('overview.shareBoard')}
    >
      {copied ? t('overview.linkCopied') : t('overview.shareBoard')}
    </button>
  );
}
