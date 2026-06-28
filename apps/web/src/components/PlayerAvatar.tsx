/** Player photo with responsive sizing, lazy load, and initials fallback. */
export function PlayerAvatar({ name, photoUrl }: { name: string; photoUrl?: string | null }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt=""
        width={40}
        height={40}
        loading="lazy"
        decoding="async"
        className="h-10 w-10 rounded-full object-cover bg-[var(--color-line)]"
      />
    );
  }

  return (
    <span
      aria-hidden
      className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-line)] text-xs font-semibold text-[var(--color-muted)]"
    >
      {initials}
    </span>
  );
}
