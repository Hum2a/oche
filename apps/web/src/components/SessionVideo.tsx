import { useEffect, useState } from 'react';

type VideoSource = { src: string; type: string };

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

/** Video player that orders sources via Media Capabilities when available. */
export function SessionVideo({
  videoUrl,
  videoPoster,
  hlsUrl,
}: {
  videoUrl: string;
  videoPoster?: string | null;
  hlsUrl?: string | null;
}) {
  const [sources, setSources] = useState<VideoSource[]>(() => buildCandidates(videoUrl, hlsUrl));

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
    <video
      className="aspect-video w-full max-w-3xl rounded-lg bg-black"
      controls
      preload="metadata"
      width={1280}
      height={720}
      poster={videoPoster ?? undefined}
    >
      {sources.map((s) => (
        <source key={`${s.type}:${s.src}`} src={s.src} type={s.type} />
      ))}
      <track kind="captions" />
    </video>
  );
}
