import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { History } from './History';

vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getVirtualItems: () =>
      Array.from({ length: count }, (_, index) => ({
        index,
        key: index,
        start: index * 72,
        size: 72,
      })),
    getTotalSize: () => count * 72,
  }),
}));

vi.mock('@/lib/api', () => ({
  api: {
    listSessions: vi.fn(),
  },
}));

import { api } from '@/lib/api';

const SESSION_ID = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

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
  beforeEach(() => {
    vi.mocked(api.listSessions).mockResolvedValue({
      data: [
        {
          id: SESSION_ID,
          status: 'completed' as const,
          title: 'Office League Final',
          createdAt: '2026-05-20T18:00:00.000Z',
          playerCount: 2,
          videoPoster: null,
        },
      ],
      nextCursor: null,
    });
  });

  it('renders session links for match history navigation', async () => {
    renderHistory();

    expect(await screen.findByLabelText('Match history')).toBeInTheDocument();
    expect(api.listSessions).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'completed' }),
    );
    const link = screen.getByRole('link', { name: /Office League Final/i });
    expect(link).toHaveAttribute('href', `/history/${SESSION_ID}`);
  });
});
