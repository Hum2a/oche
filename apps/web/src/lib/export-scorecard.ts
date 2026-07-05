import type { Session } from '@oche/shared';

export type ScorecardLabels = {
  title: string;
  session: string;
  status: string;
  date: string;
  players: string;
  events: string;
  player: string;
  score: string;
  delta: string;
  when: string;
  footer: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatScorecardDate(iso: string): string {
  return formatDate(iso);
}

function scorecardHtml(session: Session, labels: ScorecardLabels): string {
  const playerNames = new Map(session.players.map((p) => [p.id, p.name]));

  const playerRows = session.players
    .map(
      (p) =>
        `<tr><td>${escapeHtml(p.name)}</td><td style="text-align:right;font-weight:600">${p.score}</td></tr>`,
    )
    .join('');

  const eventRows = session.scoreEvents
    .map((e) => {
      const name = playerNames.get(e.playerId) ?? labels.player;
      const delta = e.delta > 0 ? `+${e.delta}` : String(e.delta);
      return `<tr>
        <td>${escapeHtml(name)}</td>
        <td>${delta}</td>
        <td style="text-align:right">${e.newScore}</td>
        <td style="color:#666">${escapeHtml(formatDate(e.createdAt))}</td>
      </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(session.title)} - ${escapeHtml(labels.title)}</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; color: #111; }
    h1 { margin: 0 0 0.25rem; font-size: 1.5rem; }
    .meta { color: #555; margin-bottom: 1.5rem; font-size: 0.9rem; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 1.5rem; }
    th, td { border-bottom: 1px solid #ddd; padding: 0.5rem 0.25rem; text-align: left; }
    th { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; color: #666; }
    footer { margin-top: 2rem; font-size: 0.75rem; color: #888; }
    @media print { body { margin: 1rem; } }
  </style>
</head>
<body>
  <h1>${escapeHtml(session.title)}</h1>
  <p class="meta">
    ${escapeHtml(labels.session)}: ${escapeHtml(session.id)} ·
    ${escapeHtml(labels.status)}: ${escapeHtml(session.status)} ·
    ${escapeHtml(labels.date)}: ${escapeHtml(formatDate(session.createdAt))}
  </p>
  <h2>${escapeHtml(labels.players)}</h2>
  <table>
    <thead><tr><th>${escapeHtml(labels.player)}</th><th style="text-align:right">${escapeHtml(labels.score)}</th></tr></thead>
    <tbody>${playerRows}</tbody>
  </table>
  ${
    session.scoreEvents.length
      ? `<h2>${escapeHtml(labels.events)}</h2>
  <table>
    <thead><tr>
      <th>${escapeHtml(labels.player)}</th>
      <th>${escapeHtml(labels.delta)}</th>
      <th style="text-align:right">${escapeHtml(labels.score)}</th>
      <th>${escapeHtml(labels.when)}</th>
    </tr></thead>
    <tbody>${eventRows}</tbody>
  </table>`
      : ''
  }
  <footer>${escapeHtml(labels.footer)}</footer>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;
}

/** Open a print-ready scorecard in a new tab (Save as PDF via browser print). */
export function exportSessionScorecard(session: Session, labels: ScorecardLabels): void {
  const html = scorecardHtml(session, labels);
  const win = window.open('', '_blank', 'noopener,noreferrer,width=800,height=900');
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
}

/** @internal exported for unit tests */
export { scorecardHtml };
