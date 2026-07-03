import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Overview } from './Overview';

const SESSION_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const PLAYER_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

const summary = {
  id: SESSION_ID,
  status: 'active' as const,
  title: 'Friday Night 501',
  createdAt: '2026-06-01T12:00:00.000Z',
  playerCount: 1,
  videoPoster: null,
};

const session = {
  ...summary,
  videoUrl: null,
  hlsUrl: null,
  updatedAt: '2026-06-01T12:00:00.000Z',
  players: [{ id: PLAYER_ID, name: 'Alice', score: 40, photoUrl: null, position: 0 }],
  scoreEvents: [],
};

const patchScores = vi.fn().mockResolvedValue({ ok: true });

vi.mock('@/hooks/useLiveSession', () => ({
  useLiveSession: () => ({ connected: true }),
}));

vi.mock('@/lib/api', () => ({
  api: {
    listSessions: vi.fn(),
    getSession: vi.fn(),
    patchScores: (...args: unknown[]) => patchScores(...args),
    patchSession: vi.fn(),
  },
}));

import { api } from '@/lib/api';

function renderOverview() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <Overview />
    </QueryClientProvider>,
  );
}

describe('Overview', () => {
  beforeEach(() => {
    vi.mocked(api.listSessions).mockResolvedValue({ data: [summary], nextCursor: null });
    vi.mocked(api.getSession).mockResolvedValue(session);
    patchScores.mockClear();
  });

  it('bumps a player score optimistically and calls the API', async () => {
    const user = userEvent.setup();
    renderOverview();

    await screen.findByRole('heading', { name: summary.title });
    const score = screen.getByLabelText('Alice score');
    expect(score).toHaveTextContent('40');

    await user.click(screen.getByRole('button', { name: 'Increase Alice' }));

    await waitFor(() => expect(score).toHaveTextContent('41'));
    expect(patchScores).toHaveBeenCalledWith(SESSION_ID, [{ playerId: PLAYER_ID, delta: 1 }]);
  });
});
