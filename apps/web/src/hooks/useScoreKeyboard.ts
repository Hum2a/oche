import { useEffect } from 'react';

export type ScoreKeyboardHandlers = {
  onFocusPlayer: (index: number) => void;
  onBump: (delta: number) => void;
  onUndo: () => void;
  onToggleHelp: () => void;
};

type UseScoreKeyboardOptions = {
  enabled: boolean;
  playerCount: number;
  focusedIndex: number;
  handlers: ScoreKeyboardHandlers;
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/** Lane-side keyboard scoring when focus is not in a form field. */
export function useScoreKeyboard({
  enabled,
  playerCount,
  focusedIndex,
  handlers,
}: UseScoreKeyboardOptions) {
  useEffect(() => {
    if (!enabled) return;

    function onKeyDown(e: KeyboardEvent) {
      if (isEditableTarget(e.target)) return;

      if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        if (idx < playerCount) {
          e.preventDefault();
          handlers.onFocusPlayer(idx);
        }
        return;
      }

      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handlers.onBump(1);
        return;
      }

      if (e.key === '-') {
        e.preventDefault();
        handlers.onBump(-1);
        return;
      }

      if (e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        handlers.onUndo();
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        handlers.onToggleHelp();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [enabled, playerCount, focusedIndex, handlers]);
}
