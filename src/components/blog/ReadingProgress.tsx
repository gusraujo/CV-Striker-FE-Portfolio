'use client';

import { useEffect, useState } from 'react';

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const article = document.querySelector('[data-blog-article]');
      if (!article) return;

      const rect = article.getBoundingClientRect();
      const articleTop = window.scrollY + rect.top;
      const articleHeight = article.clientHeight;
      const viewportHeight = window.innerHeight;
      const raw = ((window.scrollY - articleTop + viewportHeight * 0.18) / articleHeight) * 100;

      setProgress(Math.min(100, Math.max(0, raw)));
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left pointer-events-none"
      style={{
        transform: `scaleX(${progress / 100})`,
        background: 'linear-gradient(90deg, var(--color-accent), var(--color-brand-purple), var(--color-lime-dark))',
        boxShadow: '0 0 24px rgba(107, 79, 255, 0.18)',
      }}
    />
  );
}
