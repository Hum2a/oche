import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GAME_GUIDES, type GameId } from '@/content/game-guides';
import {
  DEFAULT_HISTORY_FILTERS,
  type HistoryDateFilter,
  type HistoryFiltersState,
  type HistoryGameFilter,
  type HistoryPlayerFilter,
  type HistorySort,
  type HistoryStatusFilter,
  type HistoryVideoFilter,
  countActiveHistoryFilters,
  hasActiveHistoryFilters,
} from '@/lib/history-filters';
import { Button } from '@/components/ui/button';
import { fieldControlClass } from '@/components/ui/form-fields';
import { cn } from '@/lib/utils';

type Option<T extends string> = { value: T; label: string };

type FilterGroupProps<T extends string> = {
  label: string;
  hint: string;
  name: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
};

function FilterChevron() {
  return (
    <svg
      aria-hidden
      className="oche-collapse-chevron h-4 w-4 shrink-0 text-[var(--color-muted)]"
      viewBox="0 0 20 20"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function FilterGroup<T extends string>({ label, hint, name, value, options, onChange }: FilterGroupProps<T>) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-[var(--color-chalk)]">{label}</legend>
      <p className="text-xs leading-snug text-[var(--color-muted)]">{hint}</p>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {options.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
              name={name}
              onClick={() => onChange(opt.value)}
              className={cn(
                'oche-interactive oche-press rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                selected
                  ? 'border-[var(--color-oche)] bg-[var(--color-oche)]/15 text-[var(--color-chalk)]'
                  : 'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-muted)] hover:border-[var(--color-oche)]/40 hover:text-[var(--color-chalk)]',
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

const GAME_FILTER_IDS: GameId[] = ['501', 'around-the-clock', 'killer', 'cricket', 'general'];

type HistoryFiltersPanelProps = {
  filters: HistoryFiltersState;
  onChange: (next: HistoryFiltersState) => void;
  totalLoaded: number;
  matchCount: number;
};

export function HistoryFiltersPanel({
  filters,
  onChange,
  totalLoaded,
  matchCount,
}: HistoryFiltersPanelProps) {
  const { t } = useTranslation();
  const contentId = useId();
  const [expanded, setExpanded] = useState(false);

  const statusOptions: Option<HistoryStatusFilter>[] = [
    { value: 'completed', label: t('history.filters.status.completed') },
    { value: 'active', label: t('history.filters.status.active') },
    { value: 'all', label: t('history.filters.status.all') },
  ];

  const videoOptions: Option<HistoryVideoFilter>[] = [
    { value: 'any', label: t('history.filters.video.any') },
    { value: 'with-video', label: t('history.filters.video.withVideo') },
    { value: 'no-video', label: t('history.filters.video.noVideo') },
  ];

  const gameOptions: Option<HistoryGameFilter>[] = [
    { value: 'any', label: t('history.filters.game.any') },
    ...GAME_FILTER_IDS.map((id) => ({
      value: id as HistoryGameFilter,
      label: id === 'general' ? t('history.filters.game.other') : GAME_GUIDES[id].name,
    })),
  ];

  const playerOptions: Option<HistoryPlayerFilter>[] = [
    { value: 'any', label: t('history.filters.players.any') },
    { value: '2', label: t('history.filters.players.two') },
    { value: '3', label: t('history.filters.players.three') },
    { value: '4plus', label: t('history.filters.players.fourPlus') },
  ];

  const dateOptions: Option<HistoryDateFilter>[] = [
    { value: 'any', label: t('history.filters.date.any') },
    { value: '7d', label: t('history.filters.date.week') },
    { value: '30d', label: t('history.filters.date.month') },
    { value: '365d', label: t('history.filters.date.year') },
  ];

  const sortOptions: Option<HistorySort>[] = [
    { value: 'newest', label: t('history.filters.sort.newest') },
    { value: 'oldest', label: t('history.filters.sort.oldest') },
    { value: 'title-asc', label: t('history.filters.sort.titleAsc') },
  ];

  const activeCount = countActiveHistoryFilters(filters);
  const advancedActiveCount = countActiveHistoryFilters({ ...filters, search: '' });

  function patch(partial: Partial<HistoryFiltersState>) {
    onChange({ ...filters, ...partial });
  }

  return (
    <section
      data-open={expanded ? 'true' : 'false'}
      className="oche-guide oche-surface rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)]"
      aria-label={t('history.filters.ariaLabel')}
    >
      <div className="space-y-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1 space-y-1">
            <label htmlFor="history-search" className="text-sm font-medium text-[var(--color-chalk)]">
              {t('history.filters.searchLabel')}
            </label>
            <input
              id="history-search"
              type="search"
              value={filters.search}
              onChange={(e) => patch({ search: e.target.value })}
              placeholder={t('history.searchPlaceholder')}
              className={cn(fieldControlClass, 'w-full px-3 py-2 text-sm sm:max-w-md')}
            />
            <p className="text-xs text-[var(--color-muted)]">{t('history.filters.searchHint')}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <p className="text-sm text-[var(--color-muted)]" aria-live="polite">
              {t('history.filters.resultsSummary', { shown: matchCount, total: totalLoaded })}
            </p>
            {hasActiveHistoryFilters(filters) ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange({ ...DEFAULT_HISTORY_FILTERS })}
              >
                {t('history.filters.clear', { count: activeCount })}
              </Button>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          className="oche-interactive oche-press flex w-full items-center justify-between gap-3 rounded-md border border-[var(--color-line)] px-3 py-2 text-left hover:border-[var(--color-oche)]/40"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded((open) => !open)}
        >
          <span>
            <span className="block text-sm font-medium text-[var(--color-chalk)]">
              {t('history.filters.toggleLabel')}
            </span>
            <span className="text-xs text-[var(--color-muted)]">{t('history.filters.toggleHint')}</span>
          </span>
          <span className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
            {!expanded && advancedActiveCount > 0 ? (
              <span className="rounded-full border border-[var(--color-oche)]/40 bg-[var(--color-oche)]/10 px-2 py-0.5 text-[var(--color-chalk)]">
                {t('history.filters.activeBadge', { count: advancedActiveCount })}
              </span>
            ) : null}
            <span>{expanded ? t('history.filters.toggleHide') : t('history.filters.toggleShow')}</span>
            <FilterChevron />
          </span>
        </button>
      </div>

      <div className="oche-collapse px-4 pb-4 pt-0" data-open={expanded ? 'true' : 'false'}>
        <div className="oche-collapse__inner">
          <div id={contentId} className="oche-collapse__body">
            <div className="grid gap-5 border-t border-[var(--color-line)] pt-4 sm:grid-cols-2 xl:grid-cols-3">
              <FilterGroup
                label={t('history.filters.status.label')}
                hint={t('history.filters.status.hint')}
                name="history-status"
                value={filters.status}
                options={statusOptions}
                onChange={(status) => patch({ status })}
              />
              <FilterGroup
                label={t('history.filters.video.label')}
                hint={t('history.filters.video.hint')}
                name="history-video"
                value={filters.video}
                options={videoOptions}
                onChange={(video) => patch({ video })}
              />
              <FilterGroup
                label={t('history.filters.game.label')}
                hint={t('history.filters.game.hint')}
                name="history-game"
                value={filters.gameFormat}
                options={gameOptions}
                onChange={(gameFormat) => patch({ gameFormat })}
              />
              <FilterGroup
                label={t('history.filters.players.label')}
                hint={t('history.filters.players.hint')}
                name="history-players"
                value={filters.playerCount}
                options={playerOptions}
                onChange={(playerCount) => patch({ playerCount })}
              />
              <FilterGroup
                label={t('history.filters.date.label')}
                hint={t('history.filters.date.hint')}
                name="history-date"
                value={filters.dateRange}
                options={dateOptions}
                onChange={(dateRange) => patch({ dateRange })}
              />
              <FilterGroup
                label={t('history.filters.sort.label')}
                hint={t('history.filters.sort.hint')}
                name="history-sort"
                value={filters.sort}
                options={sortOptions}
                onChange={(sort) => patch({ sort })}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
