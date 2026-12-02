'use client';

import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  hoverable?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className = '', children, hoverable = true, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`bg-surface rounded-2xl border border-border p-4 sm:p-6 shadow-[var(--dashboard-card-shadow)] transition-all duration-200 ${
          hoverable ? 'hover:border-border-hover hover:-translate-y-0.5 hover:shadow-[var(--dashboard-card-hover-shadow)]' : ''
        } ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
