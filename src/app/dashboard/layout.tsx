'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { MobileDock } from '@/components/dashboard/MobileDock';
import { PageTransition } from '@/components/dashboard/PageTransition';
import { AnimationContext } from '@/contexts/AnimationContext';
import { useAuth } from '@/hooks/useAuth';
import { TutorialProvider, useTutorial, TUTORIAL_STORAGE_KEY } from '@/contexts/TutorialContext';
import { TutorialOverlay } from '@/components/tutorial/TutorialOverlay';

const DASHBOARD_THEME_KEY = 'cvstriker:dashboard-theme';

type DashboardTheme = 'light' | 'dark';

function readDashboardTheme(): DashboardTheme {
  if (typeof window === 'undefined') return 'light';
  return localStorage.getItem(DASHBOARD_THEME_KEY) === 'dark' ? 'dark' : 'light';
}

function TutorialAutoStart() {
  const { start } = useTutorial();
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (localStorage.getItem(TUTORIAL_STORAGE_KEY) !== 'done') {
      const t = setTimeout(start, 700);
      return () => clearTimeout(t);
    }
  }, [start]);
  return null;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isReady, isAdmin, hasCandidateProfile } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<DashboardTheme>(readDashboardTheme);

  useEffect(() => {
    if (!isReady) return;
    if (!user) { router.replace('/login'); return; }
    if (!hasCandidateProfile && !isAdmin) { router.replace('/onboarding'); return; }

  }, [isReady, user, hasCandidateProfile, isAdmin, router]);

  useEffect(() => {
    localStorage.setItem(DASHBOARD_THEME_KEY, theme);
  }, [theme]);

  if (!isReady || !user) return null;
  if (!hasCandidateProfile && !isAdmin) return null;

  return (
    <TutorialProvider>
    <AnimationContext.Provider value={{ disableReveal: true }}>
    <div className={`dashboard-shell ${theme === 'dark' ? 'dashboard-theme-dark' : 'dashboard-theme-light'} flex h-screen overflow-hidden bg-bg text-dark`}>
      <TutorialAutoStart />
      <TutorialOverlay />
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        theme={theme}
        onToggleTheme={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
      />

      <main className="relative h-screen flex-1 overflow-x-hidden overflow-y-auto md:ml-64 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {/* Dashed Grid Background */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            backgroundImage: `
              linear-gradient(to right, var(--dashboard-grid-color) 1px, transparent 1px),
              linear-gradient(to bottom, var(--dashboard-grid-color) 1px, transparent 1px)
            `,
            backgroundSize: '20px 20px',
            backgroundPosition: '0 0, 0 0',
            maskImage: `
              repeating-linear-gradient(to right, black 0px, black 3px, transparent 3px, transparent 8px),
              repeating-linear-gradient(to bottom, black 0px, black 3px, transparent 3px, transparent 8px)
            `,
            WebkitMaskImage: `
              repeating-linear-gradient(to right, black 0px, black 3px, transparent 3px, transparent 8px),
              repeating-linear-gradient(to bottom, black 0px, black 3px, transparent 3px, transparent 8px)
            `,
            maskComposite: 'intersect',
            WebkitMaskComposite: 'source-in',
          }}
        />

        <div className="relative z-10">
          <div className="md:hidden sticky top-0 z-20 bg-surface/95 backdrop-blur-sm border-b border-border flex items-center justify-center px-4 h-14">
            <Image src="/Logo.png" alt="CV Striker" width={400} height={128} className="h-7 w-auto" priority />
          </div>

          <div className="p-4 pb-20 md:pb-10 md:p-10 max-w-5xl mx-auto">
            <PageTransition>{children}</PageTransition>
          </div>
        </div>

        <MobileDock onMenuOpen={() => setSidebarOpen(true)} />
      </main>
    </div>
    </AnimationContext.Provider>
    </TutorialProvider>
  );
}
