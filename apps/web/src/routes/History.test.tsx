import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { History } from './History';

vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getVirtualItems: () =>
      Array.from({ length: count }, (_, index) => ({
        index,
        key: index,
        start: index * 88,
        size: 88,
      })),
    getTotalSize: () => count * 88,
  }),
}));

vi.mock('@/lib/api', () => ({
  api: {
    listSessions: vi.fn(),
  },
}));

vi.mock('@/lib/auth', () => ({
  useAuth: () => ({
    ready: true,
    switchingVenue: false,
    ownerId: 'owner-a',
    apiKey: 'demo-key-a',
    switchVenue: vi.fn(),
    refreshToken: vi.fn(),
  }),
}));

import { api } from '@/lib/api';

const SESSION_ID = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
const ACTIVE_ID = 'dddddddd-dddd-dddd-dddd-dddddddddddd';

function expandHistoryFilters() {
  fireEvent.click(screen.getByRole('button', { name: /Refine results/i }));
}

function renderHistory() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <History />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('History', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.mocked(api.listSessions).mockResolvedValue({
      data: [
        {
          id: SESSION_ID,
          status: 'completed' as const,
          title: 'Office League Final',
          createdAt: '2026-05-20T18:00:00.000Z',
          playerCount: 2,
          videoPoster: 'https://example.com/poster.jpg',
        },
        {
          id: ACTIVE_ID,
          status: 'active' as const,
          title: 'Friday Night 501',
          createdAt: '2026-06-28T18:00:00.000Z',
          playerCount: 3,
          videoPoster: null,
        },
      ],
      nextCursor: null,
    });
  });

  it('renders all sessions by default with no status filter', async () => {
    renderHistory();

    expect(await screen.findByLabelText('Match history')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Refine results/i })).toHaveAttribute('aria-expanded', 'false');
    expect(api.listSessions).toHaveBeenCalledWith(expect.objectContaining({ status: undefined }));
    expect(screen.getByRole('link', { name: /Office League Final/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Friday Night 501/i })).toBeInTheDocument();
  });

  it('filters client-side by search and status', async () => {
    renderHistory();
    await screen.findByRole('link', { name: /Friday Night 501/i });

    fireEvent.change(screen.getByLabelText('Find a match'), { target: { value: 'Charity' } });
    expect(
      await screen.findByText(/No matches for these filters/i, undefined, { timeout: 500 }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Find a match'), { target: { value: '' } });
    expect(
      await screen.findByRole('link', { name: /Friday Night 501/i }, { timeout: 500 }),
    ).toBeInTheDocument();

    expandHistoryFilters();
    const statusGroup = screen.getAllByRole('radiogroup', { name: 'Status' })[0]!;
    fireEvent.click(within(statusGroup).getByRole('radio', { name: 'Completed' }));
    expect(await screen.findByRole('link', { name: /Office League Final/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Friday Night 501/i })).not.toBeInTheDocument();
    await waitFor(() => {
      expect(api.listSessions).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'completed' }));
    });
  });

  it('filters by video and player count', async () => {
    renderHistory();
    expect((await screen.findAllByRole('link', { name: /Office League Final/i })).length).toBeGreaterThan(0);

    expandHistoryFilters();
    const videoGroup = screen.getAllByRole('radiogroup', { name: 'Recording' })[0]!;
    fireEvent.click(within(videoGroup).getByRole('radio', { name: 'Scores only' }));
    expect(await screen.findByRole('link', { name: /Friday Night 501/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Office League Final/i })).not.toBeInTheDocument();

    fireEvent.click(within(videoGroup).getByRole('radio', { name: 'Any' }));
    const playersGroup = screen.getAllByRole('radiogroup', { name: 'Players' })[0]!;
    fireEvent.click(within(playersGroup).getByRole('radio', { name: '3 players' }));
    expect(await screen.findByRole('link', { name: /Friday Night 501/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Office League Final/i })).not.toBeInTheDocument();

    fireEvent.click(within(playersGroup).getByRole('radio', { name: '2 players' }));
    expect(screen.getByRole('link', { name: /Office League Final/i })).toBeInTheDocument();
  });
});
