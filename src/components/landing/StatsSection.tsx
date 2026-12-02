'use client';

import { useAnimatedCounter } from '@/hooks/useAnimatedCounter';
import { ScrollReveal } from '@/components/shared/ScrollReveal';

/* ─────────────────────────────────────────
   Stat data — parsed so each item knows
   its numeric value, prefix, suffix and label.
───────────────────────────────────────────── */
const STATS_DATA = [
  {
    numericValue: 75,
    prefix: '',
    suffix: '%',
    label: 'dos currículos são descartados por software antes de um recrutador ler',
    source: 'LinkedIn, 2024',
  },
  {
    numericValue: 3,
    prefix: '',
    suffix: '×',
    label: 'mais retornos quando as keywords do CV batem com a vaga',
    source: null,
  },
  {
    numericValue: 90,
    prefix: '',
    suffix: 's',
    label: 'para análise completa: score, keywords faltando e deal breakers',
    source: null,
  },
];

/* ─────────────────────────────────────────
   StatItem — own hook call per item
───────────────────────────────────────────── */
function StatItem({
  numericValue,
  prefix,
  suffix,
  label,
  source,
  delay,
  isLast,
}: {
  numericValue: number;
  prefix: string;
  suffix: string;
  label: string;
  source: string | null;
  delay: number;
  isLast: boolean;
}) {
  const { ref, value } = useAnimatedCounter(numericValue, 1800, delay);

  return (
    <div
      className={[
        'relative flex flex-col items-center md:items-start text-center md:text-left py-8 md:py-0 md:px-10',
        !isLast
          ? 'border-b border-white/10 md:border-b-0 md:border-r md:border-white/10'
          : '',
      ].join(' ')}
    >
      {/* Animated number */}
      <div
        ref={ref}
        className="flex items-baseline gap-0.5 mb-3"
        aria-label={`${prefix}${numericValue}${suffix}`}
      >
        {prefix && (
          <span
            className="font-bold text-white/70 leading-none"
            style={{
              fontFamily: 'var(--font-family-display)',
              fontSize: 'clamp(1.75rem, 4vw, 3rem)',
            }}
          >
            {prefix}
          </span>
        )}
        <span
          className="font-bold text-white tabular-nums leading-none"
          style={{
            fontFamily: 'var(--font-family-display)',
            fontSize: 'clamp(3.5rem, 9vw, 7rem)',
            letterSpacing: '-0.04em',
          }}
        >
          {value}
        </span>
        <span
          className="font-bold text-accent leading-none"
          style={{
            fontFamily: 'var(--font-family-display)',
            fontSize: 'clamp(1.5rem, 4vw, 2.75rem)',
            letterSpacing: '-0.02em',
          }}
        >
          {suffix}
        </span>
      </div>

      {/* Label */}
      <p
        className="text-white/85 text-sm leading-relaxed max-w-[14rem]"
        style={{ fontFamily: 'var(--font-family-sans)' }}
      >
        {label}
        {source && (
          <span className="text-white/60 text-xs ml-1">({source})</span>
        )}
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────
   StatsSection
───────────────────────────────────────────── */
export function StatsSection() {
  return (
    <section
      className="relative overflow-hidden"
      style={{ background: 'var(--color-dark)' }}
    >
      {/* Subtle radial glow — top left */}
      <div
        aria-hidden
        className="absolute -top-40 -left-40 w-[32rem] h-[32rem] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(107,79,255,0.18) 0%, transparent 70%)',
        }}
      />
      {/* Subtle radial glow — bottom right */}
      <div
        aria-hidden
        className="absolute -bottom-40 -right-40 w-[28rem] h-[28rem] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(107,79,255,0.12) 0%, transparent 70%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 py-20 md:py-28">
        {/* Section header */}
        <ScrollReveal>
          <div className="max-w-2xl mb-12 md:mb-16">
            <span className="text-xs font-bold uppercase tracking-widest mb-3 block" style={{ color: 'var(--color-accent)' }}>
              Números reais
            </span>
            <h2
              className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3"
              style={{ fontFamily: 'var(--font-family-display)' }}
            >
              Por que a maioria das candidaturas{' '}
              <span style={{ color: 'rgba(255,255,255,0.65)' }}>some no vácuo</span>
            </h2>
            <p className="text-white/75 text-base leading-relaxed">
              Não é azar e não é falta de qualificação — é incompatibilidade com o que o filtro automático procura.
            </p>
          </div>
        </ScrollReveal>

        {/* Stats grid */}
        <ScrollReveal delay={150}>
          <div className="grid grid-cols-1 md:grid-cols-3">
            {STATS_DATA.map((stat, idx) => (
              <StatItem
                key={idx}
                {...stat}
                delay={idx * 180}
                isLast={idx === STATS_DATA.length - 1}
              />
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
