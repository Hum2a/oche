import { describe, expect, it } from 'vitest';
import { buildSignedMediaUrl, resolveMediaRef, signMediaKey, verifyMediaKey } from '../lib/signed-url.js';

const env = { MEDIA_SIGNING_SECRET: 'test-secret' };

describe('signed-url', () => {
  it('signs and verifies a media key', async () => {
    const key = 'videos/abc123.mp4';
    const { exp, sig } = await signMediaKey(env, key, 3600);
    expect(await verifyMediaKey(env, key, exp, sig)).toBe(true);
    expect(await verifyMediaKey(env, key, exp, `${sig}x`)).toBe(false);
    expect(await verifyMediaKey(env, key, exp - 7200, sig)).toBe(false);
  });

  it('builds fetchable URLs with path segments preserved', async () => {
    const url = await buildSignedMediaUrl('http://localhost:8787', env, 'photos/deadbeef.jpg');
    expect(url).toMatch(/^http:\/\/localhost:8787\/media\/photos\/deadbeef\.jpg\?exp=\d+&sig=[\w-]+$/);
  });

  it('passes through absolute refs and resolves R2 keys', async () => {
    const external = 'https://cdn.example/video.mp4';
    expect(await resolveMediaRef('http://localhost:8787', env, external)).toBe(external);
    const signed = await resolveMediaRef('http://localhost:8787', env, 'videos/hash.mp4');
    expect(signed).toContain('/media/videos/hash.mp4?');
    expect(await resolveMediaRef('http://localhost:8787', env, null)).toBeUndefined();
  });
});
