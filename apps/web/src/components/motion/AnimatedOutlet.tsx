import { useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { navRouteIndex, slideEnterClass } from '@/lib/motion';
import { cn } from '@/lib/utils';

/** Route outlet with horizontal slide between nav tabs and within-tab navigation. */
export function AnimatedOutlet() {
  const location = useLocation();
  const prevPath = useRef(location.pathname);
  const prevIndex = useRef(navRouteIndex(location.pathname));

  const currentIndex = navRouteIndex(location.pathname);
  let enterClass = slideEnterClass(prevIndex.current, currentIndex);

  if (currentIndex === prevIndex.current && location.pathname !== prevPath.current) {
    enterClass =
      location.pathname.length >= prevPath.current.length ? 'oche-enter-forward' : 'oche-enter-back';
  }

  prevIndex.current = currentIndex;
  prevPath.current = location.pathname;

  return (
    <div key={location.pathname} className={cn(enterClass, 'min-h-[40vh]')}>
      <Outlet />
    </div>
  );
}
