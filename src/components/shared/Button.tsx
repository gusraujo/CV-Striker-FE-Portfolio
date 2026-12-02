'use client';

import React from 'react';

type ButtonVariant = 'primary' | 'secondary';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = '',
      variant = 'primary',
      size = 'md',
      isLoading = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'font-sans font-semibold tracking-tight rounded-xl transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2';

    const variantStyles = {
      primary:
        'btn-primary text-white relative overflow-hidden group active:scale-[0.97] shadow-sm border border-transparent',
      secondary:
        'bg-surface text-dark border border-border hover:border-accent/45 hover:bg-accent-subtle/60 hover:text-accent active:scale-[0.97] shadow-sm',
    };

    const sizeStyles = {
      sm: 'px-4 py-2 text-sm',
      md: 'px-5 py-2.5 text-sm',
      lg: 'px-7 py-3.5 text-base',
    };

    return (
      <button
        ref={ref}
        className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        disabled={disabled || isLoading}
        {...props}
      >
        {variant === 'primary' && (
          <span
            aria-hidden
            className="absolute inset-0 -translate-x-[120%] group-hover:translate-x-[120%] transition-transform duration-500 skew-x-12 pointer-events-none"
            style={{ background: 'rgba(255,255,255,0.15)' }}
          />
        )}
        {isLoading ? (
          <span className="relative z-10 inline-flex items-center gap-2">
            <span className="spinner" />
            Carregando...
          </span>
        ) : (
          <span className="relative z-10">{children}</span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
