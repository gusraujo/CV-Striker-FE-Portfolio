'use client';

import { usePathname } from 'next/navigation';

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // Pages that use position:fixed overlays must not have the page-enter animation,
  // because transform (used in the keyframe) creates a containing block for fixed descendants.
  const skipAnimation = pathname.includes('cv-builder') || pathname.endsWith('/preview');

  return (
    <div key={pathname} className={skipAnimation ? undefined : 'page-enter'}>
      {children}
    </div>
  );
}
