import type { GameId } from '@/content/game-guides';
import type { Session } from '@oche/shared';
import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { Button } from '@/components/ui/button';
import { playerColor } from '@/lib/analytics-charts';
import { exportSessionScorecard, formatScorecardDate, type ScorecardLabels } from '@/lib/export-scorecard';

type ScorecardPreviewModalProps = {
  open: boolean;
  onClose: () => void;
  session: Session;
  labels: ScorecardLabels;
  gameId: GameId;
};

function pickWinnerId(session: Session, gameId: GameId): string | null {
  if (!session.players.length) return null;
  if (gameId === '501') {
    return [...session.players].sort((a, b) => a.score - b.score)[0]?.id ?? null;
  }
  return [...session.players].sort((a, b) => b.score - a.score)[0]?.id ?? null;
}

function formatDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : String(delta);
}

/** In-app scorecard preview before print / save as PDF. */
export function ScorecardPreviewModal({
  open,
  onClose,
  session,
  labels,
  gameId,
}: ScorecardPreviewModalProps) {
  const { t } = useTranslation();

  const winnerId = useMemo(() => pickWinnerId(session, gameId), [session, gameId]);
  const playerNames = useMemo(() => new Map(session.players.map((p) => [p.id, p.name])), [session.players]);

  const rankedPlayers = useMemo(() => {
    const sorted = [...session.players];
    if (gameId === '501') sorted.sort((a, b) => a.score - b.score);
    else sorted.sort((a, b) => b.score - a.score);
    return sorted;
  }, [session.players, gameId]);

  const events = useMemo(
    () =>
      [...session.scoreEvents].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      ),
    [session.scoreEvents],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const winner = rankedPlayers.find((p) => p.id === winnerId);

  return createPortal(
    <div
      className="oche-scorecard-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scorecard-preview-title"
      onClick={onClose}
    >
      <div
        className="oche-scorecard-panel oche-surface flex max-h-[min(90vh,720px)] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] shadow-2xl shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        {' '}
        <div className="relative shrink-0 border-b border-[var(--color-line)] px-5 pb-4 pt-5">
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[var(--color-oche)] to-transparent"
          />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--color-oche)]">
                {labels.title}
              </p>
              <h2
                id="scorecard-preview-title"
                className="mt-1 truncate text-xl font-semibold text-[var(--color-chalk)]"
              >
                {session.title}
              </h2>
              <p className="mt-1 text-xs text-[var(--color-muted)]">
                {formatScorecardDate(session.createdAt)} ·{' '}
                <span className="capitalize">{session.status}</span>
              </p>
            </div>
            <button
              type="button"
              className="oche-press shrink-0 rounded-md border border-[var(--color-line)] px-2.5 py-1 text-xs text-[var(--color-muted)] hover:border-[var(--color-oche)]/40 hover:text-[var(--color-chalk)]"
              onClick={onClose}
            >
              {t('sessionDetail.closePreview')}
            </button>
          </div>

          {winner ? (
            <p className="oche-scorecard-winner mt-3 rounded-lg border border-[var(--color-oche)]/30 bg-[var(--color-oche)]/10 px-3 py-2 text-sm text-[var(--color-chalk)]">
              {t('sessionDetail.scorecardWinner', { name: winner.name })}
            </p>
          ) : null}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <section>
            <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
              {labels.players}
            </h3>
            <ul className="oche-scorecard-stagger grid gap-2 sm:grid-cols-2">
              {rankedPlayers.map((player, index) => {
                const isWinner = player.id === winnerId;
                return (
                  <li
                    key={player.id}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${
                      isWinner
                        ? 'border-[var(--color-oche)]/50 bg-[var(--color-oche)]/8'
                        : 'border-[var(--color-line)] bg-[var(--color-canvas)]/40'
                    }`}
                    style={{ ['--i' as string]: index }}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-black"
                        style={{ background: playerColor(index) }}
                      >
                        {index + 1}
                      </span>
                      <PlayerAvatar name={player.name} photoUrl={player.photoUrl} className="h-8 w-8" />
                      <span className="truncate font-medium">{player.name}</span>
                    </span>
                    <span className="score text-xl tabular-nums text-[var(--color-chalk)]">
                      {player.score}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {events.length > 0 ? (
            <section className="mt-5">
              <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                {labels.events}
              </h3>
              <div className="overflow-hidden rounded-lg border border-[var(--color-line)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--color-canvas)]/60 text-[10px] uppercase tracking-wide text-[var(--color-muted)]">
                    <tr>
                      <th className="px-3 py-2 font-medium">{labels.player}</th>
                      <th className="px-3 py-2 font-medium">{labels.delta}</th>
                      <th className="px-3 py-2 text-right font-medium">{labels.score}</th>
                      <th className="hidden px-3 py-2 font-medium sm:table-cell">{labels.when}</th>
                    </tr>
                  </thead>
                  <tbody className="oche-scorecard-stagger divide-y divide-[var(--color-line)]">
                    {events.map((event, index) => (
                      <tr
                        key={event.id}
                        className="hover:bg-[var(--color-canvas)]/30"
                        style={{ ['--i' as string]: index }}
                      >
                        <td className="px-3 py-2 font-medium">
                          {playerNames.get(event.playerId) ?? labels.player}
                        </td>
                        <td className="px-3 py-2 tabular-nums text-[var(--color-oche)]">
                          {formatDelta(event.delta)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{event.newScore}</td>
                        <td className="hidden px-3 py-2 text-[var(--color-muted)] sm:table-cell">
                          {formatScorecardDate(event.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <p className="mt-4 text-center text-[10px] text-[var(--color-muted)]">{labels.footer}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[var(--color-line)] bg-[var(--color-surface)] px-5 py-3">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            {t('sessionDetail.closePreview')}
          </Button>
          <Button
            type="button"
            size="sm"
            className="oche-export-slide"
            onClick={() => exportSessionScorecard(session, labels)}
          >
            {t('sessionDetail.printScorecard')}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
