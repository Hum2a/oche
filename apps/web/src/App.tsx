import { NavLink, Outlet } from 'react-router-dom';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const tabs = [
  { to: '/', label: 'Live sessions', end: true },
  { to: '/history', label: 'Match history', end: false },
  { to: '/sessions/new', label: 'New session', end: false },
];

export default function App() {
  return (
    <div className="min-h-svh">
      <header className="border-b border-[var(--color-line)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="score text-xl tracking-tight oche-line pb-1">OCHE</span>
            <Button variant="outline" size="sm" className="hidden sm:inline-flex" asChild>
              <a href="https://github.com/humza-butt/oche" target="_blank" rel="noreferrer">
                Source
              </a>
            </Button>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <nav className="flex gap-1" aria-label="Primary">
              {tabs.map((t) => (
                <NavLink
                  key={t.to}
                  to={t.to}
                  end={t.end}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-3 py-1.5 text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-chalk)]',
                      isActive && 'bg-[var(--color-surface)] text-[var(--color-chalk)]',
                    )
                  }
                >
                  {t.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">
        <Outlet />
      </main>
    </div>
  );
}
