'use client';

import { ReactNode } from 'react';

interface GradientTextProps {
  children: ReactNode;
  className?: string;
}

export function GradientText({
  children,
  className = '',
}: GradientTextProps) {
  return (
    <span
      className={className}
      style={{
        background: 'linear-gradient(135deg, #6b4fff 0%, #7b35b0 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      }}
    >
      {children}
    </span>
  );
}
