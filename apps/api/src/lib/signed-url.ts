const DEFAULT_TTL_SEC = 3600;

function base64url(bytes: ArrayBuffer): string {
  const bin = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmac(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return base64url(sig);
}

export function signingSecret(env: { MEDIA_SIGNING_SECRET?: string }): string {
  return env.MEDIA_SIGNING_SECRET ?? 'dev-media-signing-secret-change-in-prod';
}

export async function signMediaKey(
  env: { MEDIA_SIGNING_SECRET?: string },
  key: string,
  ttlSec = DEFAULT_TTL_SEC,
): Promise<{ exp: number; sig: string }> {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const sig = await hmac(signingSecret(env), `${key}:${exp}`);
  return { exp, sig };
}

export async function verifyMediaKey(
  env: { MEDIA_SIGNING_SECRET?: string },
  key: string,
  exp: number,
  sig: string,
): Promise<boolean> {
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = await hmac(signingSecret(env), `${key}:${exp}`);
  return timingSafeEqual(expected, sig);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

export async function buildSignedMediaUrl(
  origin: string,
  env: { MEDIA_SIGNING_SECRET?: string },
  key: string,
): Promise<string> {
  const { exp, sig } = await signMediaKey(env, key);
  return `${origin}/media/${key}?exp=${exp}&sig=${sig}`;
}

/** Resolve an R2 key or legacy absolute URL to a client-fetchable URL. */
export async function resolveMediaRef(
  origin: string,
  env: { MEDIA_SIGNING_SECRET?: string },
  ref: string | null | undefined,
): Promise<string | undefined> {
  if (!ref) return undefined;
  if (ref.startsWith('http://') || ref.startsWith('https://')) return ref;
  return buildSignedMediaUrl(origin, env, ref);
}
