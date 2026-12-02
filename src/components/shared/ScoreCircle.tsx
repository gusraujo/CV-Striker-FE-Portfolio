'use client';

import { useId } from 'react';

type Size = 'sm' | 'md' | 'lg';

const SIZES: Record<Size, { wrapper: string; text: string }> = {
  sm: { wrapper: 'w-20 h-20', text: 'text-2xl' },
  md: { wrapper: 'w-28 h-28', text: 'text-4xl' },
  lg: { wrapper: 'w-36 h-36', text: 'text-5xl' },
};

const SCORE_COLORS = [
  { min: 80, text: 'text-success', from: '#16a34a', to: '#22c55e' },
  { min: 60, text: 'text-warning', from: '#d97706', to: '#f59e0b' },
  { min: 0,  text: 'text-danger',  from: '#dc2626', to: '#ef4444' },
] as const;

interface ScoreCircleProps {
  score: number;
  size?: Size;
  animated?: boolean;
}

export function ScoreCircle({ score, size = 'md', animated = true }: ScoreCircleProps) {
  const uid = useId();
  const gradientId = `sg-${uid}`;

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const color = SCORE_COLORS.find((c) => score >= c.min)!;
  const { wrapper, text } = SIZES[size];

  return (
    <div className={`relative ${wrapper} mx-auto${animated ? ' animate-score-in' : ''}`}>
      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%"   stopColor={color.from} />
            <stop offset="100%" stopColor={color.to}   />
          </linearGradient>
        </defs>

        {/* Track */}
        <circle cx="60" cy="60" r={radius}
          fill="none" stroke="currentColor" strokeWidth="6"
          className="text-border"
        />

        {/* Progress */}
        <circle cx="60" cy="60" r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={animated ? {
            transitionProperty: 'stroke-dashoffset',
            transitionDuration: '2s',
            transitionTimingFunction: 'ease-out',
          } : undefined}
        />
      </svg>

      {/* Number overlay — outside SVG to avoid the -rotate-90 */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={`font-bold ${text} ${color.text}`}>
          {Math.round(score)}
        </span>
      </div>
    </div>
  );
}
