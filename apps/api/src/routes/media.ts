import { Hono } from 'hono';
import { buildMediaKey } from '../lib/media-keys.js';
import { parseRangeHeader, validateUpload } from '../lib/media-policy.js';
import { buildSignedMediaUrl, verifyMediaKey } from '../lib/signed-url.js';
import { getDb } from '../lib/db.js';
import { resolvePrincipal } from '../principal.js';
import type { Env } from '../env.js';

const media = new Hono<{ Bindings: Env }>();

/** Upload photo/video to R2 (immutable hashed key). Requires principal header. */
media.post('/upload', async (c) => {
  const ownerId = await resolvePrincipal(c, getDb(c.env));
  if (!ownerId) return c.json({ error: 'Unauthorised' }, 401);

  const mime = c.req.header('content-type')?.split(';')[0]?.trim() ?? '';
  const bytes = await c.req.arrayBuffer();
  const checked = validateUpload(mime, bytes.byteLength);
  if (!checked.ok) return c.json({ error: checked.error }, 422);

  const key = await buildMediaKey(mime, bytes, checked.kind);
  await c.env.MEDIA.put(key, bytes, {
    httpMetadata: {
      contentType: mime,
      cacheControl: 'public, max-age=31536000, immutable',
    },
    customMetadata: { ownerId, kind: checked.kind },
  });

  const origin = new URL(c.req.url).origin;
  const url = await buildSignedMediaUrl(origin, c.env, key);

  return c.json({ key, kind: checked.kind, url }, 201);
});

/** Serve media from R2 with byte-range support; requires valid signed query params. */
media.get('/:key{.+}', async (c) => {
  const key = c.req.param('key');
  const exp = Number(c.req.query('exp'));
  const sig = c.req.query('sig') ?? '';
  const ok = await verifyMediaKey(c.env, key, exp, sig);
  if (!ok) return c.json({ error: 'Invalid or expired media URL' }, 403);

  const head = await c.env.MEDIA.head(key);
  if (!head) return c.json({ error: 'Not found' }, 404);

  const size = head.size;
  const range = parseRangeHeader(c.req.header('range'), size);

  const object = range
    ? await c.env.MEDIA.get(key, { range: { offset: range.offset, length: range.length } })
    : await c.env.MEDIA.get(key);

  if (!object) return c.json({ error: 'Not found' }, 404);

  const headers = new Headers();
  headers.set('Content-Type', head.httpMetadata?.contentType ?? 'application/octet-stream');
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  headers.set('Accept-Ranges', 'bytes');

  if (range) {
    headers.set('Content-Range', `bytes ${range.offset}-${range.offset + range.length - 1}/${size}`);
    headers.set('Content-Length', String(range.length));
    return new Response(object.body, { status: 206, headers });
  }

  headers.set('Content-Length', String(size));
  return new Response(object.body, { status: 200, headers });
});

export { media };
