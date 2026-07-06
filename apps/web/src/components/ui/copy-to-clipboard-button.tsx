import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { cn } from '@/lib/utils';

type CopyToClipboardButtonProps = {
  text: string;
  /** Button label before copy. Defaults to i18n `common.copy`. */
  label?: string;
  /** Label after a successful copy. Defaults to i18n `common.copied`. */
  copiedLabel?: string;
  /** `chip` = compact uppercase control; `button` = standard outline button. */
  variant?: 'chip' | 'button';
  className?: string;
  'aria-label'?: string;
};

/** One-click copy with shared feedback styling. */
export function CopyToClipboardButton({
  text,
  label,
  copiedLabel,
  variant = 'chip',
  className,
  'aria-label': ariaLabel,
}: CopyToClipboardButtonProps) {
  const { t } = useTranslation();
  const { copied, copy } = useCopyToClipboard();
  const copyLabel = label ?? t('common.copy');
  const doneLabel = copiedLabel ?? t('common.copied');

  if (variant === 'button') {
    return (
      <Button
        type="button"
        variant={copied ? 'default' : 'outline'}
        size="sm"
        className={cn(copied && 'oche-copy-pop', className)}
        aria-label={ariaLabel ?? copyLabel}
        onClick={(e) => void copy(text, e)}
      >
        {copied ? doneLabel : copyLabel}
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => void copy(text, e)}
      className={cn(
        'oche-press oche-interactive rounded border border-[var(--color-line)] px-2 py-0.5 text-[10px] uppercase tracking-wide hover:border-[var(--color-oche)] active:border-[var(--color-oche)]',
        copied
          ? 'oche-copy-pop border-[var(--color-oche)] text-[var(--color-oche)]'
          : 'text-[var(--color-muted)]',
        className,
      )}
      aria-label={ariaLabel ?? copyLabel}
    >
      {copied ? doneLabel : copyLabel}
    </button>
  );
}
