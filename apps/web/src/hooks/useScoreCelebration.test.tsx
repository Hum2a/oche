import { renderHook, act } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { MotionBurstProvider } from '@/components/motion/MotionBurstContext';
import { useScoreCelebration } from '@/hooks/useScoreCelebration';

function wrapper({ children }: { children: ReactNode }) {
  return <MotionBurstProvider>{children}</MotionBurstProvider>;
}

describe('useScoreCelebration', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('suppresses remote pulse for local echo within window', () => {
    const { result } = renderHook(() => useScoreCelebration(), { wrapper });

    act(() => {
      result.current.celebrateBump('player-a', 40, 41, 1);
    });

    expect(result.current.pulseId).toBe('player-a');
    expect(result.current.pulseRemote).toBe(false);

    act(() => {
      result.current.celebrateRemote('player-a', 41);
    });

    expect(result.current.pulseRemote).toBe(false);
  });

  it('allows remote pulse when score differs', () => {
    const { result } = renderHook(() => useScoreCelebration(), { wrapper });

    act(() => {
      result.current.celebrateBump('player-a', 40, 41, 1);
      result.current.celebrateRemote('player-a', 42);
    });

    expect(result.current.pulseRemote).toBe(true);
  });
});
