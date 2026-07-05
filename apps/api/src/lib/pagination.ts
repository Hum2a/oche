import type { SessionStatus } from '@oche/shared';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export type ListStatusFilter = SessionStatus | null;

export function parseListQuery(url: string): {
  limit: number;
  cursor: ListCursor | null;
  status: ListStatusFilter;
} {
  const params = new URL(url).searchParams;
  const limitRaw = Number(params.get('limit') ?? DEFAULT_LIMIT);
  const limit = Number.isFinite(limitRaw)
    ? Math.min(MAX_LIMIT, Math.max(1, Math.floor(limitRaw)))
    : DEFAULT_LIMIT;

  const cursorRaw = params.get('cursor');
  const cursor = cursorRaw ? decodeCursor(cursorRaw) : null;

  const statusRaw = params.get('status');
  const status: ListStatusFilter =
    statusRaw === 'active' || statusRaw === 'completed' ? statusRaw : null;

  return { limit, cursor, status };
}

export type ListCursor = { createdAt: string; id: string };

export function encodeCursor(cursor: ListCursor): string {
  return Buffer.from(JSON.stringify(cursor)).toString('base64url');
}

export function decodeCursor(raw: string): ListCursor | null {
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as ListCursor;
    if (typeof parsed.createdAt === 'string' && typeof parsed.id === 'string') return parsed;
    return null;
  } catch {
    return null;
  }
}
