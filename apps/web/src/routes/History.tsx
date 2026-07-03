import { useInfiniteQuery } from '@tanstack/react-query';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { QueryEmpty, QueryError } from '@/components/QueryFeedback';
import { Button } from '@/components/ui/button';
import { HistoryListSkeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';

const ROW_HEIGHT = 72;

function formatWhen(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Match history: virtualised list with cursor pagination. */
export function History() {
  const parentRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch, isRefetching } =
    useInfiniteQuery({
      queryKey: ['sessions', 'history'],
      queryFn: ({ pageParam }) => api.listSessions({ cursor: pageParam ?? undefined, limit: 20 }),
      initialPageParam: null as string | null,
      getNextPageParam: (last) => last.nextCursor,
    });

  const rows = useMemo(() => data?.pages.flatMap((p) => p.data) ?? [], [data?.pages]);

  const virtualCount = hasNextPage ? rows.length + 1 : rows.length;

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
    if (last.index >= rows.length - 1 && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [virtualItems, rows.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) return <HistoryListSkeleton />;
  if (error) {
    return (
      <QueryError
        message="Couldn’t load match history."
        onRetry={() => void refetch()}
        retrying={isRefetching}
      />
    );
  }
  if (!rows.length) {
    return (
      <QueryEmpty
        title="No sessions yet"
        hint="Completed games will appear here once you end a live session."
        action={
          <Button asChild variant="outline">
            <Link to="/">View live sessions</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div
      ref={parentRef}
      className="max-h-[min(70vh,640px)] overflow-auto rounded-lg border border-[var(--color-line)]"
      aria-label="Match history"
    >
      <ul className="relative w-full" style={{ height: `${virtualizer.getTotalSize()}px` }}>
        {virtualItems.map((item) => {
          const isLoader = item.index >= rows.length;
          const s = rows[item.index];

          return (
            <li
              key={isLoader ? 'loader' : s!.id}
              className="absolute left-0 top-0 w-full px-2 py-1"
              style={{ height: `${item.size}px`, transform: `translateY(${item.start}px)` }}
            >
              {isLoader ? (
                <div className="flex h-full items-center justify-center text-sm text-[var(--color-muted)]">
                  {isFetchingNextPage ? 'Loading more…' : 'Scroll for more'}
                </div>
              ) : (
                <Link
                  to={`/history/${s!.id}`}
                  className="flex h-full items-center gap-4 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-2 hover:border-[var(--color-oche)]"
                >
                  {s!.videoPoster ? (
                    <img
                      src={s!.videoPoster}
                      alt=""
                      width={80}
                      height={45}
                      loading="lazy"
                      decoding="async"
                      className="aspect-video h-11 w-20 shrink-0 rounded object-cover bg-[var(--color-line)]"
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="flex aspect-video h-11 w-20 shrink-0 items-center justify-center rounded bg-[var(--color-line)] text-xs text-[var(--color-muted)]"
                    >
                      No video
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
  );
}
