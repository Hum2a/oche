import type { Session } from '@oche/shared';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { exportSessionScorecard, type ScorecardLabels } from '@/lib/export-scorecard';

type SessionCompletePanelProps = {
  session: Session;
};

/** Shown after a live session is ended - guides operator to history and export. */
export function SessionCompletePanel({ session }: SessionCompletePanelProps) {
  const { t } = useTranslation();

  const scorecardLabels: ScorecardLabels = {
    title: t('scorecard.title'),
    session: t('scorecard.session'),
    status: t('scorecard.status'),
    date: t('scorecard.date'),
    players: t('scorecard.players'),
    events: t('scorecard.events'),
    player: t('scorecard.player'),
    score: t('scorecard.score'),
    delta: t('scorecard.delta'),
    when: t('scorecard.when'),
    footer: t('scorecard.footer'),
  };

  return (
    <div
      className="oche-enter-up oche-session-complete mt-6 rounded-lg border border-[var(--color-oche)]/35 bg-[var(--color-oche)]/8 px-4 py-5"
      role="status"
    >
      <p className="text-lg font-semibold text-[var(--color-chalk)]">{t('overview.completeTitle')}</p>
      <p className="mt-1 text-sm text-[var(--color-muted)]">{t('overview.completeHint')}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild>
          <Link to={`/history/${session.id}`}>{t('overview.viewInHistory')}</Link>
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => exportSessionScorecard(session, scorecardLabels)}
        >
          {t('sessionDetail.exportScorecard')}
        </Button>
      </div>
    </div>
  );
}
