import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import type { Env } from '../env.js';

const OWNER_A = '11111111-1111-1111-1111-111111111111';
const OWNER_B = '22222222-2222-2222-2222-222222222222';
const SESSION_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const PLAYER_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

const mockSession = {
  id: SESSION_ID,
  ownerId: OWNER_A,
  status: 'active' as const,
  title: 'Test Session',
  videoUrl: null,
  videoPoster: null,
  hlsUrl: null,
  createdAt: new Date('2026-06-01T12:00:00.000Z'),
  updatedAt: new Date('2026-06-01T12:00:00.000Z'),
};

const mockPlayer = {
  id: PLAYER_ID,
  sessionId: SESSION_ID,
  name: 'Alice',
  score: 40,
  photoUrl: null,
  position: 0,
};

const mockTx = {
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  execute: vi.fn(),
};

vi.mock('@oche/db', () => ({
  createDb: vi.fn(() => ({})),
  withPrincipal: vi.fn(async (_db, ownerId, fn) => {
    if (ownerId === OWNER_B) {
      const emptyTx = {
        select: vi.fn(() => ({
          from: vi.fn(() => ({
            where: vi.fn(() => ({
              orderBy: vi.fn(() => ({
                limit: vi.fn(async () => []),
              })),
            })),
          })),
        })),
      };
      return fn(emptyTx);
    }
    return fn(mockTx);
  }),
  sessions: { id: 'id', createdAt: 'createdAt', ownerId: 'ownerId' },
  players: { id: 'id', sessionId: 'sessionId', position: 'position' },
  scoreEvents: { playerId: 'playerId', createdAt: 'createdAt' },
}));

function chainSelect(rows: unknown[]) {
  const limit = vi.fn(async () => rows);
  const orderBy = vi.fn(() => ({ limit, orderBy: vi.fn(() => ({ limit })) }));
  const where = vi.fn(() => ({ orderBy, limit, where: vi.fn(() => ({ orderBy, limit })) }));
  const from = vi.fn(() => ({ where, orderBy, limit }));
  mockTx.select.mockReturnValue({ from });
  return { where, orderBy, limit };
}

function mockEnv(): Env {
  return {
    DATABASE_URL: 'postgresql://test',
    APP_ORIGIN: 'http://localhost:5173',
    ENVIRONMENT: 'development',
    SESSION_ROOM: {
      idFromName: () => ({ fetch: vi.fn(async () => new Response(JSON.stringify({ ok: true }))) }),
    } as unknown as Env['SESSION_ROOM'],
    MEDIA: {} as Env['MEDIA'],
  };
}

describe('sessions API routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /health is public', async () => {
    const app = createApp();
    const res = await app.request('/health', {}, mockEnv());
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true });
  });

  it('GET /openapi.json is public', async () => {
    const app = createApp();
    const res = await app.request('/openapi.json', {}, mockEnv());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { openapi: string };
    expect(body.openapi).toBe('3.1.0');
  });

  it('returns 401 without principal header', async () => {
    const app = createApp();
    const res = await app.request('/sessions', {}, mockEnv());
    expect(res.status).toBe(401);
  });

  it('GET /sessions returns paginated summaries', async () => {
    chainSelect([mockSession]);
    mockTx.select.mockImplementationOnce(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          orderBy: vi.fn(() => ({
            limit: vi.fn(async () => [mockSession]),
          })),
        })),
      })),
    }));
    mockTx.select.mockImplementationOnce(() => ({
      from: vi.fn(() => ({
        where: vi.fn(async () => [mockPlayer]),
      })),
    }));

    const app = createApp();
    const res = await app.request('/sessions', { headers: { 'x-oche-owner': 'demo-key-a' } }, mockEnv());
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('max-age=15');
    const body = (await res.json()) as { data: unknown[]; nextCursor: string | null };
    expect(body.data).toHaveLength(1);
  });

  it('GET /sessions/:id returns 404 when hidden by RLS', async () => {
    chainSelect([]);
    mockTx.select.mockReturnValue({
      from: vi.fn(() => ({
        where: vi.fn(async () => []),
      })),
    });

    const app = createApp();
    const res = await app.request(
      `/sessions/${SESSION_ID}`,
      { headers: { 'x-oche-owner': 'demo-key-a' } },
      mockEnv(),
    );
    expect(res.status).toBe(404);
  });

  it('POST /sessions rejects unknown keys (strict Zod)', async () => {
    const app = createApp();
    const res = await app.request(
      '/sessions',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-oche-owner': 'demo-key-a' },
        body: JSON.stringify({ title: 'x', players: [{ name: 'A' }], extra: true }),
      },
      mockEnv(),
    );
    expect(res.status).toBe(422);
    const body = (await res.json()) as { error: string; issues?: unknown[] };
    expect(body.error).toBe('Invalid body');
    expect(body.issues?.length).toBeGreaterThan(0);
  });

  it('PATCH /sessions/:id rejects empty body', async () => {
    const app = createApp();
    const res = await app.request(
      `/sessions/${SESSION_ID}`,
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', 'x-oche-owner': 'demo-key-a' },
        body: JSON.stringify({}),
      },
      mockEnv(),
    );
    expect(res.status).toBe(422);
  });

  it('RLS isolation: other owner sees empty list', async () => {
    const app = createApp();
    const res = await app.request('/sessions', { headers: { 'x-oche-owner': 'demo-key-b' } }, mockEnv());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: unknown[] };
    expect(body.data).toEqual([]);
  });
});
