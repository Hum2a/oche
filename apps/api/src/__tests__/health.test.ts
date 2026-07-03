import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import type { Env } from '../env.js';

vi.mock('../lib/db.js', () => ({
  getDb: vi.fn(() => ({
    execute: vi.fn(async () => [{ ok: 1 }]),
  })),
  getConnectionString: vi.fn(),
}));

function mockEnv(): Env {
  return {
    DATABASE_URL: 'postgresql://test',
    APP_ORIGIN: 'http://localhost:5173',
    ENVIRONMENT: 'development',
    SESSION_ROOM: {
      idFromName: () => ({ fetch: vi.fn(async () => new Response('{}')) }),
    } as unknown as Env['SESSION_ROOM'],
    MEDIA: {} as Env['MEDIA'],
  };
}

describe('health', () => {
  it('GET /health returns liveness', async () => {
    const app = createApp();
    const res = await app.request('/health', {}, mockEnv());
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, env: 'development' });
    expect(res.headers.get('X-Trace-Id')).toBeTruthy();
  });

  it('GET /health?deep=1 pings the database', async () => {
    const app = createApp();
    const res = await app.request('/health?deep=1', {}, mockEnv());
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, db: 'ok' });
  });
});
