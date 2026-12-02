'use client';

import { useEffect, useState } from 'react';
import { useScrollReveal } from '@/hooks/useScrollReveal';

interface ProgressBarProps {
  value: number;
  label: string;
  showPercent?: boolean;
  delay?: number;
  color?: string;
}

export function ProgressBar({
  value,
  label,
  showPercent = true,
  delay = 0,
  color = 'var(--color-accent)',
}: ProgressBarProps) {
  const { ref, isVisible } = useScrollReveal();
  const [animatedValue, setAnimatedValue] = useState(0);

  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(() => {
      const start = performance.now();
      const duration = 1200;
      const tick = (now: number) => {
        const progress = Math.min((now - start) / duration, 1);
        // ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        setAnimatedValue(Math.round(eased * value));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, delay);
    return () => clearTimeout(timer);
  }, [isVisible, value, delay]);

  return (
    <div ref={ref as React.RefObject<HTMLDivElement>}>
      <div className="flex justify-between mb-1.5">
        <span className="text-xs font-medium text-muted">{label}</span>
        {showPercent && (
          <span className="text-xs font-semibold text-dark">{animatedValue}%</span>
        )}
      </div>
      <div className="w-full rounded-full h-2" style={{ background: '#ddd9f2' }}>
        <div
          className="h-2 rounded-full transition-all"
          style={{
            width: isVisible ? `${value}%` : '0%',
            background: color,
            transitionDuration: '1.2s',
            transitionDelay: `${delay}ms`,
            transitionTimingFunction: 'cubic-bezier(0.33, 1, 0.68, 1)',
          }}
        />
      </div>
    </div>
  );
}
