import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MotionBurstProvider } from '@/components/motion/MotionBurstContext';
import { LiveStatusProvider } from '@/lib/live-status';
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
  render(
    <QueryClientProvider client={qc}>
      <LiveStatusProvider>
        <MotionBurstProvider>
          <Overview />
        </MotionBurstProvider>
      </LiveStatusProvider>
    </QueryClientProvider>,
  );
  return { qc };
}

describe('Overview', () => {
  beforeEach(() => {
    vi.mocked(api.listSessions).mockResolvedValue({ data: [summary], nextCursor: null });
    vi.mocked(api.getSession).mockResolvedValue(session);
    patchScores.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('bumps a player score optimistically and calls the API', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderOverview();

    await screen.findByRole('heading', { name: summary.title });
    const score = screen.getByLabelText('Alice score');
    expect(score).toHaveTextContent('40');

    await user.click(screen.getByRole('button', { name: 'Increase Alice' }));

    expect(score).toHaveTextContent('41');
    expect(patchScores).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(400);

    expect(patchScores).toHaveBeenCalledWith(SESSION_ID, [{ playerId: PLAYER_ID, delta: 1 }]);
    vi.useRealTimers();
  });

  it('accumulates rapid score bumps from the query cache', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { qc } = renderOverview();

    await screen.findByRole('heading', { name: summary.title });
    const increase = screen.getByRole('button', { name: 'Increase Alice' });

    await user.click(increase);
    await user.click(increase);
    await user.click(increase);

    const cached = qc.getQueryData<typeof session>(['session', SESSION_ID]);
    expect(cached?.players[0]?.score).toBe(43);
    expect(patchScores).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(400);

    expect(patchScores).toHaveBeenCalledTimes(1);
    expect(patchScores).toHaveBeenCalledWith(SESSION_ID, [{ playerId: PLAYER_ID, delta: 3 }]);
    vi.useRealTimers();
  });
});
