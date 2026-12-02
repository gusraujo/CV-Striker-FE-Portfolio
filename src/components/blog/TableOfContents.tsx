'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { PostHeading } from '@/lib/blog';

export function TableOfContents({ headings }: { headings: PostHeading[] }) {
  const [activeId, setActiveId] = useState<string | null>(headings[0]?.id ?? null);

  useEffect(() => {
    if (!headings.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-18% 0px -65% 0px',
        threshold: 0,
      },
    );

    headings.forEach((heading) => {
      const element = document.getElementById(heading.id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [headings]);

  if (!headings.length) return null;

  return (
    <nav aria-label="Sumário do artigo" className="rounded-3xl border border-border bg-surface px-5 py-5 shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent/80">Sumário</p>
      <div className="mt-4 space-y-1.5">
        {headings.map((heading, index) => {
          const isActive = activeId === heading.id;

          return (
            <Link
              key={heading.id}
              href={`#${heading.id}`}
              className={[
                'group flex items-start gap-3 rounded-2xl px-3 py-2.5 transition-all duration-200',
                isActive
                  ? 'bg-accent/8 text-dark'
                  : 'text-muted hover:bg-surface-muted hover:text-dark',
              ].join(' ')}
            >
              <span
                className={[
                  'mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold transition-colors',
                  isActive ? 'bg-accent text-white' : 'bg-surface-muted text-muted group-hover:bg-accent/12 group-hover:text-accent',
                ].join(' ')}
              >
                {index + 1}
              </span>
              <span className="text-sm font-medium leading-5">{heading.text}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
