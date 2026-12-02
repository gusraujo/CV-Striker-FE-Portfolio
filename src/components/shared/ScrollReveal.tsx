'use client';

import { ReactNode } from 'react';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { useAnimationContext } from '@/contexts/AnimationContext';

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  scale?: boolean;
}

const directionStyles = {
  up: 'translate-y-8',
  down: '-translate-y-8',
  left: 'translate-x-8',
  right: '-translate-x-8',
};

export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  direction = 'up',
  scale = false,
}: ScrollRevealProps) {
  const { disableReveal } = useAnimationContext();
  const { ref, isVisible } = useScrollReveal<HTMLDivElement>();

  if (disableReveal) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      className={`${
        isVisible
          ? 'opacity-100 translate-x-0 translate-y-0 scale-100'
          : `opacity-0 ${directionStyles[direction]} ${scale ? 'scale-[0.97]' : ''}`
      } ${className}`}
      style={{
        transitionProperty: 'opacity, transform',
        transitionDuration: '700ms',
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}
