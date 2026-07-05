import { detectMilestone, getMotionTier, prefersReducedMotion, setMotionTier } from '@/lib/motion-effects';
import { describe, expect, it, beforeEach, vi } from 'vitest';

describe('motion-effects', () => {
  describe('detectMilestone', () => {
    it('detects 180', () => {
      expect(detectMilestone(179, 180, 1)).toEqual({ type: '180', label: '180!' });
    });

    it('detects 501', () => {
      expect(detectMilestone(500, 501, 1)).toEqual({ type: '501', label: '501!' });
    });

    it('detects bullseye at 50', () => {
      expect(detectMilestone(49, 50, 1)).toEqual({ type: 'checkout', label: 'Bullseye!' });
    });

    it('ignores decreases', () => {
      expect(detectMilestone(10, 9, -1)).toBeNull();
    });
  });

  describe('getMotionTier', () => {
    beforeEach(() => {
      localStorage.clear();
      vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
      );
    });

    it('defaults to arcade', () => {
      expect(getMotionTier()).toBe('arcade');
    });

    it('respects stored tier', () => {
      setMotionTier('normal');
      expect(getMotionTier()).toBe('normal');
    });

    it('returns subtle when reduced motion preferred', () => {
      vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
      );
      expect(getMotionTier()).toBe('subtle');
      expect(prefersReducedMotion()).toBe(true);
    });
  });
});
