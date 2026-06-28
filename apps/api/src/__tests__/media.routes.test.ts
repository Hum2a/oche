import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import type { Env } from '../env.js';
import { signMediaKey } from '../lib/signed-url.js';

function mockMediaStore() {
  const objects = new Map<string, { bytes: ArrayBuffer; contentType: string }>();
  return {
    put: vi.fn(async (key: string, body: ArrayBuffer, opts: { httpMetadata?: { contentType?: string } }) => {
      objects.set(key, {
        bytes: body,
        contentType: opts.httpMetadata?.contentType ?? 'application/octet-stream',
      });
    }),
    head: vi.fn(async (key: string) => {
      const o = objects.get(key);
      if (!o) return null;
      return { size: o.bytes.byteLength, httpMetadata: { contentType: o.contentType } };
    }),
    get: vi.fn(async (key: string, opts?: { range?: { offset: number; length: number } }) => {
      const o = objects.get(key);
      if (!o) return null;
      const slice =
        opts?.range != null
          ? o.bytes.slice(opts.range.offset, opts.range.offset + opts.range.length)
          : o.bytes;
      return { body: slice };
    }),
    objects,
  };
}

function mockEnv(media = mockMediaStore()): Env {
  return {
    DATABASE_URL: 'postgresql://test',
    APP_ORIGIN: 'http://localhost:5173',
    ENVIRONMENT: 'development',
    MEDIA_SIGNING_SECRET: 'test-secret',
    SESSION_ROOM: {
      idFromName: () => ({ fetch: vi.fn(async () => new Response('{}')) }),
    } as unknown as Env['SESSION_ROOM'],
    MEDIA: media as unknown as Env['MEDIA'],
  };
}

describe('media routes', () => {
  it('POST /media/upload requires auth', async () => {
    const app = createApp();
    const res = await app.request(
      '/media/upload',
      { method: 'POST', headers: { 'content-type': 'image/png' }, body: new Uint8Array([1, 2, 3]) },
      mockEnv(),
    );
    expect(res.status).toBe(401);
  });

  it('POST /media/upload stores immutable key', async () => {
    const store = mockMediaStore();
    const app = createApp();
    const bytes = new Uint8Array([137, 80, 78, 71]);
    const res = await app.request(
      '/media/upload',
      {
        method: 'POST',
        headers: { 'content-type': 'image/png', 'x-oche-owner': 'demo-key-a' },
        body: bytes,
      },
      mockEnv(store),
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as { key: string; kind: string; url: string };
    expect(body.kind).toBe('photo');
    expect(body.key).toMatch(/^photos\/[a-f0-9]{64}\.png$/);
    expect(body.url).toContain(body.key);
    expect(store.put).toHaveBeenCalledOnce();
  });

  it('GET /media/:key serves bytes with range support', async () => {
    const store = mockMediaStore();
    const key = 'videos/demo.mp4';
    const payload = new Uint8Array(100).map((_, i) => i);
    store.objects.set(key, { bytes: payload.buffer, contentType: 'video/mp4' });

    const { exp, sig } = await signMediaKey({ MEDIA_SIGNING_SECRET: 'test-secret' }, key);
    const app = createApp();

    const full = await app.request(`/media/${key}?exp=${exp}&sig=${sig}`, {}, mockEnv(store));
    expect(full.status).toBe(200);
    expect(full.headers.get('Accept-Ranges')).toBe('bytes');
    expect(Number(full.headers.get('Content-Length'))).toBe(100);

    const partial = await app.request(
      `/media/${key}?exp=${exp}&sig=${sig}`,
      { headers: { Range: 'bytes=0-9' } },
      mockEnv(store),
    );
    expect(partial.status).toBe(206);
    expect(partial.headers.get('Content-Range')).toBe('bytes 0-9/100');
    const chunk = new Uint8Array(await partial.arrayBuffer());
    expect(chunk).toEqual(payload.slice(0, 10));
  });

  it('GET /media/:key rejects bad signatures', async () => {
    const app = createApp();
    const res = await app.request('/media/videos/x.mp4?exp=9999999999&sig=bad', {}, mockEnv());
    expect(res.status).toBe(403);
  });
});
