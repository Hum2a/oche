import { resolveGameId, type GameId } from '@/content/game-guides';
import type { SessionSummary } from '@oche/shared';

export type HistoryStatusFilter = 'completed' | 'active' | 'all';
export type HistoryVideoFilter = 'any' | 'with-video' | 'no-video';
export type HistoryGameFilter = 'any' | GameId;
export type HistoryPlayerFilter = 'any' | '2' | '3' | '4plus';
export type HistoryDateFilter = 'any' | '7d' | '30d' | '365d';
export type HistorySort = 'newest' | 'oldest' | 'title-asc';

export type HistoryFiltersState = {
  search: string;
  status: HistoryStatusFilter;
  video: HistoryVideoFilter;
  gameFormat: HistoryGameFilter;
  playerCount: HistoryPlayerFilter;
  dateRange: HistoryDateFilter;
  sort: HistorySort;
};

export const DEFAULT_HISTORY_FILTERS: HistoryFiltersState = {
  search: '',
  status: 'all',
  video: 'any',
  gameFormat: 'any',
  playerCount: 'any',
  dateRange: 'any',
  sort: 'newest',
};

const MS_DAY = 86_400_000;

function matchesSearch(session: SessionSummary, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return session.title.toLowerCase().includes(q);
}

function matchesStatus(session: SessionSummary, status: HistoryStatusFilter): boolean {
  if (status === 'all') return true;
  return session.status === status;
}

function matchesVideo(session: SessionSummary, video: HistoryVideoFilter): boolean {
  if (video === 'any') return true;
  const hasVideo = Boolean(session.videoPoster);
  return video === 'with-video' ? hasVideo : !hasVideo;
}

function matchesGame(session: SessionSummary, gameFormat: HistoryGameFilter): boolean {
  if (gameFormat === 'any') return true;
  return resolveGameId(session.title) === gameFormat;
}

function matchesPlayerCount(session: SessionSummary, playerCount: HistoryPlayerFilter): boolean {
  if (playerCount === 'any') return true;
  if (playerCount === '4plus') return session.playerCount >= 4;
  return session.playerCount === Number(playerCount);
}

function matchesDateRange(session: SessionSummary, dateRange: HistoryDateFilter, now = Date.now()): boolean {
  if (dateRange === 'any') return true;
  const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 365;
  const cutoff = now - days * MS_DAY;
  return new Date(session.createdAt).getTime() >= cutoff;
}

export function filterHistorySessions(
  sessions: SessionSummary[],
  filters: HistoryFiltersState,
  now = Date.now(),
): SessionSummary[] {
  return sessions.filter(
    (session) =>
      matchesSearch(session, filters.search) &&
      matchesStatus(session, filters.status) &&
      matchesVideo(session, filters.video) &&
      matchesGame(session, filters.gameFormat) &&
      matchesPlayerCount(session, filters.playerCount) &&
      matchesDateRange(session, filters.dateRange, now),
  );
}

export function sortHistorySessions(sessions: SessionSummary[], sort: HistorySort): SessionSummary[] {
  const sorted = [...sessions];
  if (sort === 'newest') {
    sorted.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || a.title.localeCompare(b.title),
    );
  } else if (sort === 'oldest') {
    sorted.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() || a.title.localeCompare(b.title),
    );
  } else {
    sorted.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  }
  return sorted;
}

export function applyHistoryFilters(
  sessions: SessionSummary[],
  filters: HistoryFiltersState,
  now = Date.now(),
): SessionSummary[] {
  return sortHistorySessions(filterHistorySessions(sessions, filters, now), filters.sort);
}

/** API status param: omit when fetching everything. */
export function listSessionsStatusParam(status: HistoryStatusFilter): 'active' | 'completed' | undefined {
  if (status === 'all') return undefined;
  return status;
}

export function countActiveHistoryFilters(filters: HistoryFiltersState): number {
  let count = 0;
  if (filters.search.trim()) count++;
  if (filters.status !== DEFAULT_HISTORY_FILTERS.status) count++;
  if (filters.video !== DEFAULT_HISTORY_FILTERS.video) count++;
  if (filters.gameFormat !== DEFAULT_HISTORY_FILTERS.gameFormat) count++;
  if (filters.playerCount !== DEFAULT_HISTORY_FILTERS.playerCount) count++;
  if (filters.dateRange !== DEFAULT_HISTORY_FILTERS.dateRange) count++;
  if (filters.sort !== DEFAULT_HISTORY_FILTERS.sort) count++;
  return count;
}

export function hasActiveHistoryFilters(filters: HistoryFiltersState): boolean {
  return countActiveHistoryFilters(filters) > 0;
}
