import { posterSrcSet } from '@/lib/media-src';

/** History row thumbnail with responsive srcset when derivable. */
export function PosterThumb({ src, alt = '' }: { src: string; alt?: string }) {
  const srcSet = posterSrcSet(src);
  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? '80px' : undefined}
      alt={alt}
      width={80}
      height={45}
      loading="lazy"
      decoding="async"
      className="aspect-video h-11 w-20 shrink-0 rounded object-cover bg-[var(--color-line)]"
    />
  );
}
