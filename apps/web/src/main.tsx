import { QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import { RouteSkeleton } from '@/components/motion/RouteSkeleton';
import App from './App';
import './index.css';
import { queryClient } from './lib/query';
import { AuthProvider } from './lib/auth';

const Overview = lazy(() => import('./routes/Overview').then((m) => ({ default: m.Overview })));
const History = lazy(() => import('./routes/History').then((m) => ({ default: m.History })));
const CreateSession = lazy(() =>
  import('./routes/CreateSession').then((m) => ({ default: m.CreateSession })),
);
const SessionDetail = lazy(() =>
  import('./routes/SessionDetail').then((m) => ({ default: m.SessionDetail })),
);
const ApiKeys = lazy(() => import('./routes/ApiKeys').then((m) => ({ default: m.ApiKeys })));

function Page({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<RouteSkeleton />}>{children}</Suspense>;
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
        path: 'sessions/new',
        element: (
          <Page>
            <CreateSession />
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
      {
        path: 'settings/keys',
        element: (
          <Page>
            <ApiKeys />
          </Page>
        ),
      },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
