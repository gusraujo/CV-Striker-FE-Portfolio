'use client';

import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { GradientText } from '@/components/shared/GradientText';
import { Icon } from '@/components/shared/Icon';
import type { IconName } from '@/components/shared/Icon';

const steps: { digit: string; title: string; description: string; icon: IconName }[] = [
  {
    digit: '1',
    title: 'Cadastre seu currículo',
    description: 'Upload em PDF ou cole o texto. A IA extrai suas skills, experiências, educação e idiomas. Também é possível importar e otimizar seu perfil do LinkedIn.',
    icon: 'FileText',
  },
  {
    digit: '2',
    title: 'Cole a descrição da vaga',
    description: 'Copie a descrição de qualquer vaga. Funciona com LinkedIn, Gupy, Indeed, e qualquer outra fonte.',
    icon: 'Clipboard',
  },
  {
    digit: '3',
    title: 'Receba seu score',
    description: 'Score ATS, keywords encontradas e faltando, deal breakers e sugestões personalizadas em menos de 90 segundos.',
    icon: 'Target',
  },
  {
    digit: '4',
    title: 'Baixe o CV da vaga',
    description: 'O CV Builder gera uma variante do seu currículo exclusiva para aquela vaga — keywords inseridas no seu próprio texto, formatação ATS-friendly. Cada processo seletivo tem o seu.',
    icon: 'Sparkles',
  },
];

export function HowItWorks() {
  return (
    <section id="como-funciona" className="max-w-6xl mx-auto px-4 py-20 md:py-28">

      {/* Section header */}
      <ScrollReveal>
        <div className="max-w-2xl mb-12 md:mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-accent mb-3 block">
            Como funciona
          </span>
          <h2
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-dark mb-4 leading-tight"
            style={{ fontFamily: 'var(--font-family-display)' }}
          >
            Quatro passos.<br />
            <GradientText>Menos de 90 segundos.</GradientText>
          </h2>
          <p className="text-dark/55 text-base leading-relaxed max-w-lg">
            Da descrição da vaga ao currículo adaptado — e ao perfil LinkedIn otimizado — em poucos cliques.
          </p>
        </div>
      </ScrollReveal>

      {/* Steps wrapper — arrows sit on the 1px borders */}
      <div className="relative">
        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 rounded-2xl overflow-hidden border border-border" style={{ boxShadow: '0 8px 40px rgba(107,79,255,0.10), 0 2px 8px rgba(0,0,0,0.05)' }}>
          {steps.map((step, idx) => (
            <ScrollReveal key={step.digit} delay={idx * 100} scale>
              <div
                className={`relative bg-surface p-8 md:p-10 flex flex-col gap-6 h-full${idx > 0 ? ' border-t md:border-t-0 md:border-l border-border' : ''}`}
                style={{ boxShadow: 'inset -14px 0 28px rgba(107,79,255,0.04), inset 14px 0 28px rgba(0,0,0,0.025)' }}
              >

                {/* Number + icon row */}
                <div className="flex items-end justify-between">
                  <span
                    className="font-black leading-none select-none"
                    style={{
                      fontFamily: 'var(--font-family-display)',
                      fontSize: 'clamp(4rem, 8vw, 6rem)',
                      letterSpacing: '-0.05em',
                      color: 'var(--color-accent)',
                      opacity: 0.18,
                    }}
                    aria-hidden
                  >
                    {step.digit}
                  </span>

                  <div style={{ color: 'var(--color-accent)' }}>
                    <Icon name={step.icon} size={52} strokeWidth={1.2} />
                  </div>
                </div>

                {/* Accent bar */}
                <div
                  className="w-8 h-[3px] rounded-full"
                  style={{ background: 'var(--color-accent)' }}
                />

                {/* Text */}
                <div>
                  <h3
                    className="text-lg font-bold text-dark mb-2"
                    style={{ fontFamily: 'var(--font-family-display)' }}
                  >
                    {step.title}
                  </h3>
                  <p className="text-dark/55 text-sm leading-relaxed">
                    {step.description}
                  </p>
                </div>

              </div>
            </ScrollReveal>
          ))}
        </div>

        {/* Arrow badges — one per border, desktop only, vertically centered */}
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            aria-hidden
            className="hidden lg:flex absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-10 rounded-full items-center justify-center"
            style={{
              left: `${(i + 1) * 25}%`,
              width: 32,
              height: 32,
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              boxShadow: '0 1px 6px rgba(107,79,255,0.08)',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M9 18l6-6-6-6"
                stroke="var(--color-accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        ))}
      </div>
    </section>
  );
}
