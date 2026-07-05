/** Build srcset for ui-avatars URLs; returns undefined for other origins. */
export function avatarSrcSet(url: string): string | undefined {
  if (!url.includes('ui-avatars.com')) return undefined;
  const u = new URL(url);
  u.searchParams.set('size', '40');
  const small = u.toString();
  u.searchParams.set('size', '80');
  const large = u.toString();
  return `${small} 40w, ${large} 80w`;
}

/** Poster/thumbnail srcset - ui-avatars density variants or Cloudflare-style width params. */
export function posterSrcSet(url: string): string | undefined {
  if (url.includes('ui-avatars.com')) {
    const u = new URL(url);
    u.searchParams.set('size', '80');
    const small = u.toString();
    u.searchParams.set('size', '160');
    const large = u.toString();
    return `${small} 80w, ${large} 160w`;
  }

  try {
    const u = new URL(url);
    if (u.searchParams.has('w') || u.searchParams.has('width')) {
      const base = u.toString();
      u.searchParams.set('w', '160');
      return `${base} 80w, ${u.toString()} 160w`;
    }
  } catch {
    return undefined;
  }

  return undefined;
}
