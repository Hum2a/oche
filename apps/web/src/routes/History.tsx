import { useInfiniteQuery } from '@tanstack/react-query';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HistoryFiltersPanel } from '@/components/HistoryFiltersPanel';
import { PosterThumb } from '@/components/PosterThumb';
import { QueryEmpty, QueryError } from '@/components/QueryFeedback';
import { Button } from '@/components/ui/button';
import { HistoryListSkeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import {
  DEFAULT_HISTORY_FILTERS,
  applyHistoryFilters,
  listSessionsStatusParam,
  type HistoryFiltersState,
} from '@/lib/history-filters';

const ROW_HEIGHT = 72;

function formatWhen(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function useDebouncedValue<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/** Match history: virtualised list with cursor pagination and client-side filters. */
export function History() {
  const { t } = useTranslation();
  const parentRef = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState<HistoryFiltersState>(DEFAULT_HISTORY_FILTERS);
  const debouncedSearch = useDebouncedValue(filters.search, 200);
  const effectiveFilters = useMemo(
    () => ({ ...filters, search: debouncedSearch }),
    [filters, debouncedSearch],
  );
  const apiStatus = listSessionsStatusParam(filters.status);

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch, isRefetching } =
    useInfiniteQuery({
      queryKey: ['sessions', 'history', apiStatus ?? 'all'],
      queryFn: ({ pageParam }) =>
        api.listSessions({
          cursor: pageParam ?? undefined,
          limit: 20,
          status: apiStatus,
        }),
      initialPageParam: null as string | null,
      getNextPageParam: (last) => last.nextCursor,
    });

  const rows = useMemo(() => data?.pages.flatMap((p) => p.data) ?? [], [data?.pages]);

  const filteredRows = useMemo(
    () => applyHistoryFilters(rows, effectiveFilters),
    [rows, effectiveFilters],
  );

  const virtualCount = hasNextPage ? filteredRows.length + 1 : filteredRows.length;

  const virtualizer = useVirtualizer({
    count: virtualCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 6,
  });

  const virtualItems = virtualizer.getVirtualItems();

  useEffect(() => {
    const last = virtualItems.at(-1);
    if (!last) return;
    if (last.index >= filteredRows.length - 1 && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [virtualItems, filteredRows.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) return <HistoryListSkeleton />;
  if (error) {
    return (
      <QueryError
        message={t('history.loadError')}
        onRetry={() => void refetch()}
        retrying={isRefetching}
      />
    );
  }

  const showEmpty = !rows.length;
  const showNoMatches = !showEmpty && !filteredRows.length;

  if (showEmpty) {
    return (
      <div className="oche-enter-up space-y-4">
        <HistoryPageHeader />
        <HistoryFiltersPanel
          filters={filters}
          onChange={setFilters}
          totalLoaded={0}
          matchCount={0}
        />
        <QueryEmpty
          title={t('history.emptyTitle')}
          hint={t('history.emptyHint')}
          action={
            <Button asChild variant="outline">
              <Link to="/">{t('history.viewLive')}</Link>
            </Button>
          }
          emptyGhost
        />
      </div>
    );
  }

  return (
    <div className="oche-enter-up space-y-4">
      <HistoryPageHeader />
      <HistoryFiltersPanel
        filters={filters}
        onChange={setFilters}
        totalLoaded={rows.length}
        matchCount={filteredRows.length}
      />

      {showNoMatches ? (
        <QueryEmpty title={t('history.noFilterMatches')} hint={t('history.noFilterMatchesHint')} />
      ) : (
        <div
          ref={parentRef}
          className="max-h-[min(70vh,640px)] overflow-auto rounded-lg border border-[var(--color-line)]"
          aria-label={t('history.title')}
        >
          <ul className="relative w-full" style={{ height: `${virtualizer.getTotalSize()}px` }}>
            {virtualItems.map((item) => {
              const isLoader = item.index >= filteredRows.length;
              const s = filteredRows[item.index];

              return (
                <li
                  key={isLoader ? 'loader' : s!.id}
                  className="absolute left-0 top-0 w-full px-2 py-1"
                  style={{ height: `${item.size}px`, transform: `translateY(${item.start}px)` }}
                >
                  {isLoader ? (
                    <div className="oche-shimmer flex h-full items-center justify-center rounded-lg text-sm text-[var(--color-muted)]">
                      {isFetchingNextPage ? t('history.loadingMore') : t('history.scrollForMore')}
                    </div>
                  ) : (
                    <Link
                      to={`/history/${s!.id}`}
                      className="oche-history-card oche-surface oche-lift flex h-full items-center gap-4 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-2 hover:border-[var(--color-oche)]/60"
                      style={{ animationDelay: `${Math.min(item.index, 8) * 45}ms` }}
                    >
                      {s!.videoPoster ? (
                        <PosterThumb src={s!.videoPoster} className="oche-history-card__poster" />
                      ) : (
                        <span
                          aria-hidden
                          className="oche-history-card__poster flex aspect-video h-11 w-20 shrink-0 items-center justify-center rounded bg-[var(--color-line)] text-xs text-[var(--color-muted)]"
                        >
                          {t('history.noVideo')}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{s!.title}</span>
                        <span className="text-sm text-[var(--color-muted)]">
                          {formatWhen(s!.createdAt)} · {s!.playerCount} players · {s!.status}
                        </span>
                      </span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function HistoryPageHeader() {
  const { t } = useTranslation();
  return (
    <header>
      <h1 className="text-2xl font-semibold">{t('history.title')}</h1>
      <p className="mt-1 text-sm text-[var(--color-muted)]">{t('history.subtitle')}</p>
    </header>
  );
}
