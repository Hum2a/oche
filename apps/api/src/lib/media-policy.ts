/** Allowed MIME types and size limits for uploads. */
export const PHOTO_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
export const VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'application/vnd.apple.mpegurl',
  'application/x-mpegURL',
]);

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

export type MediaKind = 'photo' | 'video';

export function classifyMedia(mime: string): MediaKind | null {
  if (PHOTO_MIMES.has(mime)) return 'photo';
  if (VIDEO_MIMES.has(mime)) return 'video';
  return null;
}

export function maxBytesFor(kind: MediaKind): number {
  if (kind === 'photo') return MAX_PHOTO_BYTES;
  return MAX_VIDEO_BYTES;
}

export function extensionFor(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/avif':
      return 'avif';
    case 'video/mp4':
      return 'mp4';
    case 'video/webm':
      return 'webm';
    case 'application/vnd.apple.mpegurl':
    case 'application/x-mpegURL':
      return 'm3u8';
    default:
      return 'bin';
  }
}

export function validateUpload(
  mime: string,
  size: number,
): { ok: true; kind: MediaKind } | { ok: false; error: string } {
  const kind = classifyMedia(mime);
  if (!kind) return { ok: false, error: 'Unsupported media type' };
  const max = maxBytesFor(kind);
  if (size <= 0) return { ok: false, error: 'Empty body' };
  if (size > max) return { ok: false, error: `File exceeds ${kind} limit (${max} bytes)` };
  return { ok: true, kind };
}

/** Parse a Range header for video byte-range requests. */
export function parseRangeHeader(
  range: string | undefined,
  size: number,
): { offset: number; length: number } | null {
  if (!range?.startsWith('bytes=')) return null;
  const [startStr, endStr] = range.slice(6).split('-', 2);
  if (startStr === undefined) return null;

  let start: number;
  let end: number;

  if (startStr === '') {
    const suffixLen = Number(endStr);
    if (!Number.isFinite(suffixLen) || suffixLen <= 0) return null;
    start = Math.max(0, size - suffixLen);
    end = size - 1;
  } else {
    start = Number(startStr);
    end = endStr === '' || endStr === undefined ? size - 1 : Number(endStr);
  }

  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return null;

  return { offset: start, length: end - start + 1 };
}
