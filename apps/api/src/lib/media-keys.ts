import { extensionFor } from './media-policy.js';

/** Build an immutable content-addressed R2 key. */
export async function buildMediaKey(
  mime: string,
  bytes: ArrayBuffer,
  kind: 'photo' | 'video',
): Promise<string> {
  const hash = await sha256Hex(bytes);
  const ext = extensionFor(mime);
  return `${kind}s/${hash}.${ext}`;
}

async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
