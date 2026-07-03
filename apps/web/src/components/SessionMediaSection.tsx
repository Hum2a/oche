import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { FIELD_TOOLTIPS } from '@/content/field-tooltips';
import { MediaUpload } from '@/components/MediaUpload';
import { api } from '@/lib/api';

/** Upload game video / poster and attach to a session via PATCH. */
export function SessionMediaSection({ sessionId, hasVideo }: { sessionId: string; hasVideo: boolean }) {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);

  async function attach(fields: { videoUrl?: string; videoPoster?: string; hlsUrl?: string }) {
    setNotice(null);
    await api.patchSession(sessionId, fields);
    await qc.invalidateQueries({ queryKey: ['session', sessionId] });
    await qc.invalidateQueries({ queryKey: ['sessions'] });
    await qc.invalidateQueries({ queryKey: ['sessions', 'history'] });
    setNotice('Media attached to this session.');
  }

  return (
    <section className="grid gap-3" aria-labelledby="session-media-heading">
      <h2 id="session-media-heading" className="text-lg font-semibold">
        Session media
      </h2>
      {!hasVideo ? (
        <p className="text-sm text-[var(--color-muted)]">No video yet — upload a clip or poster below.</p>
      ) : null}

      <MediaUpload
        accept="video/mp4,video/webm"
        label="Game video"
        tooltip={FIELD_TOOLTIPS.gameVideo}
        hint="MP4 or WebM · max 100 MB · stored in R2 with signed URLs"
        onUploaded={async (result) => attach({ videoUrl: result.key })}
      />

      <MediaUpload
        accept="image/jpeg,image/png,image/webp,image/avif"
        label="Poster frame"
        tooltip={FIELD_TOOLTIPS.posterFrame}
        hint="JPEG, PNG, WebP, or AVIF · max 5 MB"
        onUploaded={async (result) => attach({ videoPoster: result.key })}
      />

      {notice ? <p className="text-sm text-[var(--color-oche)]">{notice}</p> : null}
    </section>
  );
}
