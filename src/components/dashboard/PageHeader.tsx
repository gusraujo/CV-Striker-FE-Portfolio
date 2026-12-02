import { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow?: string;
  title: string | ReactNode;
  subtitle?: string | ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  className = '',
}: PageHeaderProps) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 flex-wrap mb-8 ${className}`}>
      <div>
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-widest text-accent mb-1">
            {eyebrow}
          </p>
        )}
        <h1
          className="text-2xl sm:text-3xl font-black leading-tight"
          style={{
            fontFamily: 'var(--font-family-display)',
            background: 'linear-gradient(135deg, var(--dashboard-heading-start) 0%, var(--dashboard-heading-end) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <div className="text-sm font-medium text-muted mt-1">{subtitle}</div>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-3 w-full sm:w-auto sm:shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
