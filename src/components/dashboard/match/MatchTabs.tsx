'use client';

import { useEffect, useState } from 'react';

export type MatchTabId = 'resumo' | 'compatibilidade' | 'melhorar';

export const MATCH_TABS: { id: MatchTabId; label: string; shortLabel: string }[] = [
  { id: 'resumo',          label: 'Resumo executivo', shortLabel: 'Resumo' },
  { id: 'compatibilidade', label: 'Compatibilidade',  shortLabel: 'Compatibilidade' },
  { id: 'melhorar',        label: 'Como melhorar',    shortLabel: 'Melhorar' },
];

interface Props {
  active: MatchTabId;
  onChange: (id: MatchTabId) => void;
}

export function MatchTabs({ active, onChange }: Props) {
  const [animate, setAnimate] = useState(false);
  useEffect(() => { setAnimate(true); }, []);
  const idx = MATCH_TABS.findIndex(t => t.id === active);

  return (
    <div className="bg-surface-muted rounded-xl p-1">
      <div className="relative grid w-full" style={{ gridTemplateColumns: `repeat(${MATCH_TABS.length}, 1fr)` }}>
        <div
          style={{
            position: 'absolute', top: 0, bottom: 0, left: 0,
            width: `${100 / MATCH_TABS.length}%`,
            background: 'var(--color-surface)',
            borderRadius: 8,
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
            transform: `translateX(${idx * 100}%)`,
            transition: animate ? 'transform 260ms cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
            pointerEvents: 'none',
          }}
        />
        {MATCH_TABS.map(t => (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`relative z-10 px-2 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-center whitespace-nowrap transition-colors leading-tight ${
              active === t.id ? 'text-dark' : 'text-muted hover:text-dark'
            }`}
          >
            <span className="hidden sm:inline">{t.label}</span>
            <span className="sm:hidden">{t.shortLabel}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
