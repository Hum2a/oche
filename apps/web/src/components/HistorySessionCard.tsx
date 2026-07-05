import { getGameGuide, resolveGameId, type GameId } from '@/content/game-guides';
import type { SessionSummary } from '@oche/shared';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PosterThumb } from '@/components/PosterThumb';
import { cn } from '@/lib/utils';

const GAME_THEME: Record<GameId, { card: string; poster: string; accent: string }> = {
  '501': {
    card: 'oche-history-card--501',
    poster: 'oche-history-card__poster--501',
    accent: 'from-[var(--color-oche)] via-[var(--color-oche)]/40 to-transparent',
  },
  'around-the-clock': {
    card: 'oche-history-card--clock',
    poster: 'oche-history-card__poster--clock',
    accent: 'from-[var(--color-amber)] via-[var(--color-amber)]/35 to-transparent',
  },
  killer: {
    card: 'oche-history-card--killer',
    poster: 'oche-history-card__poster--killer',
    accent: 'from-[#e879f9] via-[#e879f9]/35 to-transparent',
  },
  cricket: {
    card: 'oche-history-card--cricket',
    poster: 'oche-history-card__poster--cricket',
    accent: 'from-[#6eb5ff] via-[#6eb5ff]/35 to-transparent',
  },
  general: {
    card: 'oche-history-card--general',
    poster: 'oche-history-card__poster--general',
    accent: 'from-[var(--color-muted)] via-[var(--color-muted)]/25 to-transparent',
  },
};

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function gameShortLabel(gameId: GameId): string {
  if (gameId === '501') return '501';
  if (gameId === 'around-the-clock') return 'ATC';
  if (gameId === 'killer') return 'Killer';
  if (gameId === 'cricket') return 'Cricket';
  return 'House';
}

type HistorySessionCardProps = {
  session: SessionSummary;
  animationDelayMs?: number;
};

export function HistorySessionCard({ session, animationDelayMs = 0 }: HistorySessionCardProps) {
  const { t } = useTranslation();
  const gameId = resolveGameId(session.title);
  const theme = GAME_THEME[gameId];
  const gameName = getGameGuide(gameId).name;
  const isLive = session.status === 'active';
  const hasVideo = Boolean(session.videoPoster);

  return (
    <Link
      to={`/history/${session.id}`}
      className={cn(
        'oche-history-card oche-surface oche-lift group relative flex h-full items-center gap-3 overflow-hidden rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-2.5 pr-4 hover:border-[var(--color-oche)]/50 sm:gap-4 sm:px-4',
        theme.card,
        isLive && 'oche-history-card--live',
      )}
      style={{ animationDelay: `${animationDelayMs}ms` }}
    >
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b opacity-90',
          theme.accent,
        )}
      />
      <span
        aria-hidden
        className="oche-history-card__glow pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-[var(--duration-normal)] group-hover:opacity-100"
      />

      {hasVideo ? (
        <PosterThumb src={session.videoPoster!} className="oche-history-card__poster relative z-[1]" />
      ) : (
        <span
          aria-hidden
          className={cn(
            'oche-history-card__poster oche-history-card__poster-fallback relative z-[1] flex aspect-video h-12 w-[4.5rem] shrink-0 flex-col items-center justify-center rounded-md border border-white/5 text-center sm:h-[3.25rem] sm:w-20',
            theme.poster,
          )}
        >
          <span className="text-[10px] font-bold uppercase tracking-wide text-white/90">
            {gameShortLabel(gameId)}
          </span>
        </span>
      )}

      <span className="relative z-[1] min-w-0 flex-1">
        <span className="block truncate font-medium text-[var(--color-chalk)]">{session.title}</span>
        <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label={t('history.cardMeta')}>
          <li>
            <span className="oche-history-tag oche-history-tag--date">{formatWhen(session.createdAt)}</span>
          </li>
          <li>
            <span className="oche-history-tag oche-history-tag--players">
              {t('history.tagPlayers', { count: session.playerCount })}
            </span>
          </li>
          <li>
            <span
              className={cn(
                'oche-history-tag',
                isLive ? 'oche-history-tag--live' : 'oche-history-tag--completed',
              )}
            >
              {isLive ? t('history.tagLive') : t('history.tagCompleted')}
            </span>
          </li>
          <li>
            <span
              className={cn('oche-history-tag oche-history-tag--game', `oche-history-tag--game-${gameId}`)}
            >
              {gameName}
            </span>
          </li>
          {hasVideo ? (
            <li>
              <span className="oche-history-tag oche-history-tag--video">{t('history.tagVideo')}</span>
            </li>
          ) : null}
        </ul>
      </span>
    </Link>
  );
}
