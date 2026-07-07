import { useTranslation } from 'react-i18next';

type ScoreShortcutsHelpProps = {
  open: boolean;
  onClose: () => void;
};

/** Keyboard shortcut reference for live scoring. */
export function ScoreShortcutsHelp({ open, onClose }: ScoreShortcutsHelpProps) {
  const { t } = useTranslation();

  if (!open) return null;

  const rows = [
    { keys: '1-9', action: t('overview.shortcuts.focusPlayer') },
    { keys: '+ / -', action: t('overview.shortcuts.bumpScore') },
    { keys: 'u', action: t('overview.shortcuts.undo') },
    { keys: '?', action: t('overview.shortcuts.toggleHelp') },
  ];

  return (
    <div
      id="score-shortcuts-dialog"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
      onClick={onClose}
    >
      <div
        className="oche-enter-up w-full max-w-sm rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="shortcuts-title" className="text-sm font-semibold">
            {t('overview.shortcuts.title')}
          </h2>
          <button
            type="button"
            className="text-xs text-[var(--color-muted)] hover:text-[var(--color-chalk)]"
            onClick={onClose}
          >
            {t('overview.shortcuts.close')}
          </button>
        </div>
        <ul className="space-y-2 text-sm">
          {rows.map((row) => (
            <li key={row.keys} className="flex items-center justify-between gap-3">
              <kbd className="rounded border border-[var(--color-line)] bg-[var(--color-canvas)] px-2 py-0.5 font-mono text-xs">
                {row.keys}
              </kbd>
              <span className="text-[var(--color-muted)]">{row.action}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
