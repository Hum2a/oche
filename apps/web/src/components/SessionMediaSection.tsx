import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FIELD_TOOLTIPS } from '@/content/field-tooltips';
import { MediaUpload } from '@/components/MediaUpload';
import { api } from '@/lib/api';

/** Upload game video / poster and attach to a session. */
export function SessionMediaSection({ sessionId, hasVideo }: { sessionId: string; hasVideo: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);

  async function attach(fields: { videoUrl?: string; videoPoster?: string; hlsUrl?: string }) {
    setNotice(null);
    await api.patchSession(sessionId, fields);
    await qc.invalidateQueries({ queryKey: ['session', sessionId] });
    await qc.invalidateQueries({ queryKey: ['sessions'] });
    await qc.invalidateQueries({ queryKey: ['sessions', 'history'] });
    setNotice(t('media.savedNotice'));
  }

  return (
    <section className="grid gap-3" aria-labelledby="session-media-heading">
      <h2 id="session-media-heading" className="text-lg font-semibold">
        {t('media.sectionTitle')}
      </h2>
      {!hasVideo ? (
        <p className="text-sm text-[var(--color-muted)]">{t('media.noVideoYet')}</p>
      ) : null}

      <MediaUpload
        accept="video/mp4,video/webm"
        label="Game video"
        tooltip={FIELD_TOOLTIPS.gameVideo}
        hint={t('media.videoHint')}
        onUploaded={async (result) => attach({ videoUrl: result.key })}
      />

      <MediaUpload
        accept="image/jpeg,image/png,image/webp,image/avif"
        label="Poster frame"
        tooltip={FIELD_TOOLTIPS.posterFrame}
        hint={t('media.posterHint')}
        onUploaded={async (result) => attach({ videoPoster: result.key })}
      />

      {notice ? <p className="text-sm text-[var(--color-oche)]">{notice}</p> : null}
    </section>
  );
}
