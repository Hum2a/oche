import { useRef } from 'react';
import { slideEnterClass } from '@/lib/motion';
import { cn } from '@/lib/utils';

/** Slides panel content when `panelKey` or `index` changes (tabs, session picker). */
export function AnimatedPanel({
  panelKey,
  index,
  className,
  children,
}: {
  panelKey: string;
  index: number;
  className?: string;
  children: React.ReactNode;
}) {
  const prevIndex = useRef(index);
  const enterClass = slideEnterClass(prevIndex.current, index);
  prevIndex.current = index;

  return (
    <div key={panelKey} className={cn(enterClass, className)}>
      {children}
    </div>
  );
}
