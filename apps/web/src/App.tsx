import { useLocation, Link } from 'react-router-dom';
import { AnimatedOutlet } from '@/components/motion/AnimatedOutlet';
import { TabStrip } from '@/components/motion/TabStrip';
import { ThemeToggle } from '@/components/ThemeToggle';
import { OwnerSwitcher } from '@/components/OwnerSwitcher';
import { Button } from '@/components/ui/button';
import { useNavActiveId } from '@/lib/motion';

const NAV_TABS = [
  { id: '/', to: '/', label: 'Live sessions', end: true },
  { id: '/history', to: '/history', label: 'Match history', end: false },
  { id: '/sessions/new', to: '/sessions/new', label: 'New session', end: false },
];

export default function App() {
  const { pathname } = useLocation();
  const activeId = useNavActiveId(pathname);

  return (
    <div className="min-h-svh oche-enter-fade">
      <header className="oche-surface border-b border-[var(--color-line)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3 oche-enter-up">
            <span className="score text-xl tracking-tight oche-line pb-1">OCHE</span>
            <Button variant="outline" size="sm" className="hidden sm:inline-flex" asChild>
              <a href="https://github.com/humza-butt/oche" target="_blank" rel="noreferrer">
                Source
              </a>
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <OwnerSwitcher />
            <Button variant="outline" size="sm" className="hidden md:inline-flex" asChild>
              <Link to="/settings/keys">API keys</Link>
            </Button>
            <ThemeToggle />
            <TabStrip items={NAV_TABS} activeId={activeId} ariaLabel="Primary" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">
        <AnimatedOutlet />
      </main>
    </div>
  );
}
