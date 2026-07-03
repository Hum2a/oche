import { describe, expect, it } from 'vitest';
import { signJwt, verifyJwt } from '../lib/jwt.js';

describe('jwt', () => {
  const secret = 'test-jwt-secret';

  it('signs and verifies a token', async () => {
    const sub = '11111111-1111-1111-1111-111111111111';
    const token = await signJwt(sub, secret, 60);
    const payload = await verifyJwt(token, secret);
    expect(payload).toEqual({ sub });
  });

  it('rejects tampered tokens', async () => {
    const token = await signJwt('11111111-1111-1111-1111-111111111111', secret, 60);
    const bad = `${token}x`;
    expect(await verifyJwt(bad, secret)).toBeNull();
  });

  it('rejects expired tokens', async () => {
    const token = await signJwt('11111111-1111-1111-1111-111111111111', secret, -1);
    expect(await verifyJwt(token, secret)).toBeNull();
  });
});
