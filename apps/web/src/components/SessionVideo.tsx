import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

type VideoSource = { src: string; type: string };

export type SessionVideoHandle = {
  seekToRatio: (ratio: number) => void;
};

function buildCandidates(videoUrl: string, hlsUrl?: string | null): VideoSource[] {
  const out: VideoSource[] = [];
  if (hlsUrl) out.push({ src: hlsUrl, type: 'application/vnd.apple.mpegurl' });
  const isWebm = videoUrl.includes('.webm');
  out.push({ src: videoUrl, type: isWebm ? 'video/webm' : 'video/mp4' });
  return out;
}

async function rankByMediaCapabilities(sources: VideoSource[]): Promise<VideoSource[]> {
  if (
    !('mediaCapabilities' in navigator) ||
    typeof navigator.mediaCapabilities?.decodingInfo !== 'function'
  ) {
    return sources;
  }

  const scored = await Promise.all(
    sources.map(async (source) => {
      try {
        const info = await navigator.mediaCapabilities.decodingInfo({
          type: 'media-source',
          video: {
            contentType: source.type,
            width: 1280,
            height: 720,
            bitrate: 2_500_000,
            framerate: 30,
          },
        });
        const score = (info.supported ? 2 : 0) + (info.smooth ? 1 : 0) + (info.powerEfficient ? 1 : 0);
        return { source, score };
      } catch {
        return { source, score: 1 };
      }
    }),
  );

  return scored.sort((a, b) => b.score - a.score).map((row) => row.source);
}

type SessionVideoProps = {
  videoUrl: string;
  videoPoster?: string | null;
  hlsUrl?: string | null;
};

/** Video player that orders sources via Media Capabilities when available. */
export const SessionVideo = forwardRef<SessionVideoHandle, SessionVideoProps>(function SessionVideo(
  { videoUrl, videoPoster, hlsUrl },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [sources, setSources] = useState<VideoSource[]>(() => buildCandidates(videoUrl, hlsUrl));
  const [playing, setPlaying] = useState(false);

  useImperativeHandle(ref, () => ({
    seekToRatio(ratio: number) {
      const el = videoRef.current;
      if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
      const clamped = Math.min(1, Math.max(0, ratio));
      el.currentTime = clamped * el.duration;
      void el.play().catch(() => undefined);
    },
  }));

  useEffect(() => {
    let cancelled = false;
    const candidates = buildCandidates(videoUrl, hlsUrl);
    void rankByMediaCapabilities(candidates).then((ranked) => {
      if (!cancelled) setSources(ranked.length ? ranked : candidates);
    });
    return () => {
      cancelled = true;
    };
  }, [videoUrl, hlsUrl]);

  return (
    <div className={cn('oche-video-wrap relative max-w-3xl', playing && 'oche-video-wrap--playing')}>
      {videoPoster && !playing ? (
        <div
          className="oche-video-poster-fade pointer-events-none absolute inset-0 z-10 rounded-lg bg-cover bg-center opacity-100 transition-opacity duration-500"
          style={{ backgroundImage: `url(${videoPoster})` }}
          aria-hidden
        />
      ) : null}
      <video
        ref={videoRef}
        className="aspect-video w-full rounded-lg bg-black"
        controls
        preload="metadata"
        width={1280}
        height={720}
        poster={videoPoster ?? undefined}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        {sources.map((s) => (
          <source key={`${s.type}:${s.src}`} src={s.src} type={s.type} />
        ))}
        <track kind="captions" />
      </video>
    </div>
  );
});
