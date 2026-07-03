import { AnimatedOutlet } from '@/components/motion/AnimatedOutlet';
import { AppHeader } from '@/components/AppHeader';
import { OfflineBanner } from '@/components/OfflineBanner';

export default function App() {
  return (
    <div className="min-h-svh oche-enter-fade">
      <OfflineBanner />
      <AppHeader />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-5">
        <AnimatedOutlet />
      </main>
    </div>
  );
}
