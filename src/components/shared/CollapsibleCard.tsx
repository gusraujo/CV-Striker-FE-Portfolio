'use client';

import React, { useState } from 'react';

interface CollapsibleCardProps {
  title: React.ReactNode;
  subtitle?: string;
  defaultOpen?: boolean;
  badge?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function CollapsibleCard({
  title,
  subtitle,
  defaultOpen = false,
  badge,
  className = '',
  children,
}: CollapsibleCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      className={`bg-surface rounded-2xl border border-border p-6 shadow-[0_2px_8px_rgba(0,0,0,0.06)] ${className}`}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-start justify-between gap-3 text-left group"
        aria-expanded={open}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="text-base font-bold tracking-wide uppercase text-dark/80">{title}</h3>
            {badge}
          </div>
          {subtitle && <p className="text-sm text-dark/50 mt-1">{subtitle}</p>}
        </div>
        <div className={`flex items-center justify-center shrink-0 mt-0.5 select-none transition-all duration-200 rounded-full ${
          open
            ? 'w-6 h-6 text-dark/30'
            : 'w-7 h-7 text-accent bg-accent/10 border border-accent/25 shadow-[0_0_0_3px_rgba(107,79,255,0.06)] group-hover:bg-accent/18 group-hover:shadow-[0_0_0_4px_rgba(107,79,255,0.10)]'
        }`}>
          <svg
            width="12" height="12" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
            className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          >
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </div>
      </button>

      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        }`}
      >
        <div className="overflow-hidden">
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
