import { describe, expect, it } from 'vitest';
import { decodeCursor, encodeCursor, parseListQuery } from '../lib/pagination.js';

describe('pagination cursor', () => {
  it('round-trips a cursor', () => {
    const cursor = { createdAt: '2026-01-01T12:00:00.000Z', id: '11111111-1111-1111-1111-111111111111' };
    const encoded = encodeCursor(cursor);
    expect(decodeCursor(encoded)).toEqual(cursor);
  });

  it('returns null for invalid cursor', () => {
    expect(decodeCursor('not-valid')).toBeNull();
  });

  it('parses optional status filter', () => {
    const q = parseListQuery('http://localhost/sessions?status=completed&limit=10');
    expect(q.status).toBe('completed');
    expect(q.limit).toBe(10);
  });
});
