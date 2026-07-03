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
