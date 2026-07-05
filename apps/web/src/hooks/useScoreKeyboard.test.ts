import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useScoreKeyboard } from './useScoreKeyboard';

describe('useScoreKeyboard', () => {
  it('calls handlers for digit and bump keys', () => {
    const onFocusPlayer = vi.fn();
    const onBump = vi.fn();
    const onUndo = vi.fn();
    const onToggleHelp = vi.fn();

    renderHook(() =>
      useScoreKeyboard({
        enabled: true,
        playerCount: 2,
        focusedIndex: 0,
        handlers: { onFocusPlayer, onBump, onUndo, onToggleHelp },
      }),
    );

    document.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true }));
    expect(onFocusPlayer).toHaveBeenCalledWith(1);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true }));
    expect(onBump).toHaveBeenCalledWith(1);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'u', bubbles: true }));
    expect(onUndo).toHaveBeenCalled();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true }));
    expect(onToggleHelp).toHaveBeenCalled();
  });
});
