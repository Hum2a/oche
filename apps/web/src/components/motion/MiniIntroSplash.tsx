import { useCallback, useEffect, useRef, useState } from 'react';
import { BubbleCanvas } from '@/components/intro/BubbleCanvas';
import { cn } from '@/lib/utils';

type MiniIntroSplashProps = {
  onComplete: () => void;
};

/** Short 501 flash + bubble burst after session created (~0.9s). */
export function MiniIntroSplash({ onComplete }: MiniIntroSplashProps) {
  const [phase, setPhase] = useState<'flash' | 'burst' | 'done'>('flash');
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('burst'), 450);
    const t2 = window.setTimeout(() => {
      setPhase('done');
      finish();
    }, 950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [finish]);

  if (phase === 'done') return null;

  return (
    <div className="oche-mini-intro fixed inset-0 z-[100] overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-[#06080c]/95" />
      <BubbleCanvas active burst={phase === 'burst'} />
      <div
        className={cn(
          'pointer-events-none absolute inset-0 flex flex-col items-center justify-center',
          phase === 'burst' && 'oche-mini-intro__logo--out',
        )}
      >
        <p className="score text-5xl text-[var(--color-chalk)] sm:text-6xl">501</p>
        <p className="mt-2 text-xs tracking-[0.35em] text-[var(--color-oche)] uppercase">Session live</p>
      </div>
    </div>
  );
}
