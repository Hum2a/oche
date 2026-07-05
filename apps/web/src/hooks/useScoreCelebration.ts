import { useCallback, useRef, useState } from 'react';
import { useMotionBurst } from '@/components/motion/MotionBurstContext';
import {
  detectMilestone,
  elementCenter,
  getMotionTier,
  shouldAnimateMotion,
  type MilestoneHit,
} from '@/lib/motion-effects';

const LOCAL_ECHO_MS = 2500;
const PULSE_LOCAL_MS = 550;
const PULSE_REMOTE_MS = 750;

export function useScoreCelebration() {
  const { spawnBurst } = useMotionBurst();
  const [milestone, setMilestone] = useState<MilestoneHit | null>(null);
  const [pulseId, setPulseId] = useState<string | null>(null);
  const [pulseRemote, setPulseRemote] = useState(false);
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const localEchoRef = useRef<Map<string, { newScore: number; at: number }>>(new Map());

  const clearMilestone = useCallback(() => setMilestone(null), []);

  const triggerPulse = useCallback((playerId: string, remote: boolean) => {
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    setPulseId(playerId);
    setPulseRemote(remote);
    pulseTimerRef.current = setTimeout(
      () => {
        setPulseId((id) => (id === playerId ? null : id));
        setPulseRemote(false);
        pulseTimerRef.current = null;
      },
      remote ? PULSE_REMOTE_MS : PULSE_LOCAL_MS,
    );
  }, []);

  const celebrateBump = useCallback(
    (playerId: string, prevScore: number, newScore: number, delta: number, sourceEl?: HTMLElement | null) => {
      localEchoRef.current.set(playerId, { newScore, at: Date.now() });

      const tier = getMotionTier();
      if (shouldAnimateMotion(tier)) {
        triggerPulse(playerId, false);
        if (sourceEl) {
          const { x, y } = elementCenter(sourceEl);
          spawnBurst(x, y, delta > 0 ? 'bubble' : 'coin');
        }
      }

      const hit = detectMilestone(prevScore, newScore, delta);
      if (hit) {
        setMilestone(hit);
        if (sourceEl && shouldAnimateMotion(tier)) {
          const { x, y } = elementCenter(sourceEl);
          spawnBurst(x, y, 'celebration');
        }
      }
    },
    [spawnBurst, triggerPulse],
  );

  const celebrateRemote = useCallback(
    (playerId: string, newScore: number) => {
      const entry = localEchoRef.current.get(playerId);
      if (entry && Date.now() - entry.at < LOCAL_ECHO_MS && entry.newScore === newScore) {
        return;
      }

      const tier = getMotionTier();
      if (!shouldAnimateMotion(tier)) return;

      triggerPulse(playerId, true);
    },
    [triggerPulse],
  );

  return {
    milestone,
    clearMilestone,
    pulseId,
    pulseRemote,
    celebrateBump,
    celebrateRemote,
  };
}
