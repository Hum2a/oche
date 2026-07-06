import { useTranslation } from 'react-i18next';
import { CopyToClipboardButton } from '@/components/ui/copy-to-clipboard-button';

type ShareSessionButtonProps = {
  sessionId: string;
};

/** Copy a deep link that opens this live session on another device. */
export function ShareSessionButton({ sessionId }: ShareSessionButtonProps) {
  const { t } = useTranslation();
  const url = `${window.location.origin}/?session=${sessionId}`;

  return (
    <CopyToClipboardButton
      text={url}
      label={t('overview.shareBoard')}
      copiedLabel={t('overview.linkCopied')}
      aria-label={t('overview.shareBoard')}
    />
  );
}
