import { QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import { queryClient } from './lib/query';

const Overview = lazy(() => import('./routes/Overview').then((m) => ({ default: m.Overview })));
const History = lazy(() => import('./routes/History').then((m) => ({ default: m.History })));
const SessionDetail = lazy(() =>
  import('./routes/SessionDetail').then((m) => ({ default: m.SessionDetail })),
);

function Page({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<p className="text-[var(--color-muted)]">Loading…</p>}>{children}</Suspense>;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: (
          <Page>
            <Overview />
          </Page>
        ),
      },
      {
        path: 'history',
        element: (
          <Page>
            <History />
          </Page>
        ),
      },
      {
        path: 'history/:id',
        element: (
          <Page>
            <SessionDetail />
          </Page>
        ),
      },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
