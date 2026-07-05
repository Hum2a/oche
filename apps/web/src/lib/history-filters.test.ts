import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HISTORY_FILTERS,
  applyHistoryFilters,
  countActiveHistoryFilters,
  filterHistorySessions,
  listSessionsStatusParam,
  sortHistorySessions,
} from './history-filters';
import type { SessionSummary } from '@oche/shared';

const base = (overrides: Partial<SessionSummary>): SessionSummary => ({
  id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  status: 'completed',
  title: 'Friday Night 501 - Lane 3',
  createdAt: '2026-06-01T18:00:00.000Z',
  playerCount: 3,
  videoPoster: null,
  ...overrides,
});

describe('history-filters', () => {
  const sessions: SessionSummary[] = [
    base({ id: '1', title: 'Friday Night 501', playerCount: 3, createdAt: '2026-06-28T10:00:00.000Z' }),
    base({
      id: '2',
      title: 'Office League - Quarterfinal',
      playerCount: 2,
      videoPoster: 'https://example.com/poster.jpg',
      createdAt: '2026-06-20T10:00:00.000Z',
    }),
    base({
      id: '3',
      title: 'Birthday Bash - Around the Clock',
      status: 'active',
      playerCount: 4,
      createdAt: '2026-06-10T10:00:00.000Z',
    }),
    base({
      id: '4',
      title: 'Walk-in - Bullseye Bonanza',
      status: 'active',
      playerCount: 2,
      createdAt: '2026-05-01T10:00:00.000Z',
    }),
  ];

  it('filters by search, status, video, game, players, and date', () => {
    const now = new Date('2026-06-30T12:00:00.000Z').getTime();

    expect(
      filterHistorySessions(sessions, { ...DEFAULT_HISTORY_FILTERS, search: 'office' }, now),
    ).toHaveLength(1);

    expect(
      filterHistorySessions(sessions, { ...DEFAULT_HISTORY_FILTERS, status: 'active' }, now),
    ).toHaveLength(2);

    expect(
      filterHistorySessions(sessions, { ...DEFAULT_HISTORY_FILTERS, video: 'with-video' }, now),
    ).toHaveLength(1);

    expect(
      filterHistorySessions(
        sessions,
        { ...DEFAULT_HISTORY_FILTERS, gameFormat: 'around-the-clock' },
        now,
      ),
    ).toHaveLength(1);

    expect(
      filterHistorySessions(sessions, { ...DEFAULT_HISTORY_FILTERS, playerCount: '4plus' }, now),
    ).toHaveLength(1);

    expect(
      filterHistorySessions(sessions, { ...DEFAULT_HISTORY_FILTERS, dateRange: '30d' }, now),
    ).toHaveLength(3);
  });

  it('sorts newest, oldest, and by title', () => {
    expect(sortHistorySessions(sessions, 'newest').map((s) => s.id)).toEqual(['1', '2', '3', '4']);
    expect(sortHistorySessions(sessions, 'oldest').map((s) => s.id)).toEqual(['4', '3', '2', '1']);
    expect(sortHistorySessions(sessions, 'title-asc')[0]?.title).toMatch(/^Birthday/);
  });

  it('maps status to API param', () => {
    expect(listSessionsStatusParam('completed')).toBe('completed');
    expect(listSessionsStatusParam('active')).toBe('active');
    expect(listSessionsStatusParam('all')).toBeUndefined();
  });

  it('counts active filters', () => {
    expect(countActiveHistoryFilters(DEFAULT_HISTORY_FILTERS)).toBe(0);
    expect(
      countActiveHistoryFilters({ ...DEFAULT_HISTORY_FILTERS, search: '501', video: 'with-video' }),
    ).toBe(2);
  });

  it('applyHistoryFilters combines filter and sort', () => {
    const result = applyHistoryFilters(sessions, {
      ...DEFAULT_HISTORY_FILTERS,
      sort: 'title-asc',
    });
    expect(result[0]?.title).toMatch(/^Birthday/);
    expect(result).toHaveLength(4);
  });
});
