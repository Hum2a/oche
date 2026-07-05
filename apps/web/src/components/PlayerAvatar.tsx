import { avatarSrcSet } from '@/lib/media-src';

/** Player photo with responsive sizing, lazy load, and initials fallback. */
export function PlayerAvatar({
  name,
  photoUrl,
  className,
}: {
  name: string;
  photoUrl?: string | null;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const ringClass = className ?? '';

  if (photoUrl) {
    const srcSet = avatarSrcSet(photoUrl);
    return (
      <img
        src={photoUrl}
        srcSet={srcSet}
        sizes={srcSet ? '40px' : undefined}
        alt=""
        width={40}
        height={40}
        loading="lazy"
        decoding="async"
        className={`h-10 w-10 rounded-full object-cover bg-[var(--color-line)] oche-interactive transition-transform duration-[var(--duration-normal)] hover:scale-105 ${ringClass}`}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-line)] text-xs font-semibold text-[var(--color-muted)] ${ringClass}`}
    >
      {initials}
    </span>
  );
}
