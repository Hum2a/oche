import { useCallback, useState } from 'react';
import { useMotionBurst } from '@/components/motion/MotionBurstContext';

export function useCopyToClipboard(resetMs = 2000) {
  const [copied, setCopied] = useState(false);
  const { spawnBurst } = useMotionBurst();

  const copy = useCallback(
    async (text: string, e?: React.MouseEvent<HTMLElement>) => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        if (e) spawnBurst(e.clientX, e.clientY, 'bubble');
        window.setTimeout(() => setCopied(false), resetMs);
        return true;
      } catch {
        return false;
      }
    },
    [spawnBurst, resetMs],
  );

  return { copied, copy };
}
