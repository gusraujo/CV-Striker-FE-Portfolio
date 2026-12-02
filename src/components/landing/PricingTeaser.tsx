'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { GradientText } from '@/components/shared/GradientText';
import { Icon } from '@/components/shared/Icon';
import { purchaseProMonthlySubscription } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

const PLANS = [
  {
    id: 'free',
    name: 'Gratuito',
    price: 'R$ 0',
    period: '/mês',
    tag: null,
    description: 'Para validar o produto com seu currículo real antes de pagar.',
    features: [
      'Currículo Base + 1 variação ativa',
      'Análises de vaga ilimitadas',
      'Busca de vagas gratuita',
      'Histórico das análises realizadas',
    ],
    highlighted: false,
    cta: 'Criar conta grátis',
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 'R$ 19,90',
    period: '/mês',
    tag: 'Mais popular',
    description: 'Para quem quer versões estratégicas do currículo por cargo, área ou idioma.',
    features: [
      'Currículo Base + até 5 variações ativas',
      'Ranking para escolher o melhor CV por vaga',
      'Duplicar, editar, arquivar e atualizar variações',
      'Fluxo de análise com CV específico',
    ],
    highlighted: true,
    cta: 'Assinar Pro mensal',
  },
];

export function PricingTeaser() {
  const router = useRouter();
  const { user } = useAuth();
  const [proLoading, setProLoading] = useState(false);

  const handlePro = async () => {
    if (!user) { router.push('/login?tab=register'); return; }
    setProLoading(true);
    try {
      const origin = window.location.origin;
      const session = await purchaseProMonthlySubscription(
        `${origin}/checkout/success`,
        `${origin}/checkout/cancel`,
      );
      if (session?.url?.startsWith('https://checkout.stripe.com/')) {
        window.location.assign(session.url);
      }
    } finally {
      setProLoading(false);
    }
  };

  return (
    <section id="pricing" className="relative overflow-hidden">
      {/* Grid de fundo mascarado */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(107,79,255,0.13) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(107,79,255,0.13) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
          WebkitMaskImage: `
            linear-gradient(to right,  #000 0%, #000 50%, transparent 80%, transparent 100%),
            linear-gradient(to bottom, transparent 0%, #000 10%, #000 90%, transparent 100%)
          `,
          maskImage: `
            linear-gradient(to right,  #000 0%, #000 50%, transparent 80%, transparent 100%),
            linear-gradient(to bottom, transparent 0%, #000 10%, #000 90%, transparent 100%)
          `,
          maskComposite: 'intersect',
          WebkitMaskComposite: 'source-in',
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-20 md:py-28">

        {/* Header */}
        <ScrollReveal>
          <div className="max-w-2xl mb-12 md:mb-16">
            <span className="text-xs font-bold uppercase tracking-widest text-accent mb-3 block">
              Planos
            </span>
            <h2
              className="text-3xl sm:text-4xl lg:text-5xl font-bold text-dark mb-4 leading-tight"
              style={{ fontFamily: 'var(--font-family-display)' }}
            >
              Dois planos.<br />
              <GradientText>Zero complicação.</GradientText>
            </h2>
            <p className="text-dark/55 text-base leading-relaxed max-w-lg">
              O plano <strong className="text-dark/75">Gratuito</strong> inclui análises ilimitadas com vagas reais —
              sem cartão. O <strong className="text-dark/75">Pro mensal</strong> (R$&nbsp;19,90/mês) libera a Biblioteca
              completa: múltiplas versões do currículo por cargo, área ou idioma.
            </p>

            {/* Trust signals */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-5 text-sm text-muted">
              {[
                { id: 'ts1', text: 'Análises ilimitadas, sem cartão' },
                { id: 'ts2', text: 'Pro: cancele quando quiser' },
                { id: 'ts3', text: 'Busca de vagas inclusa em todos os planos' },
              ].map((item, i) => (
                <span key={item.id} className="flex items-center gap-2">
                  {i > 0 && <span className="text-border select-none" aria-hidden>·</span>}
                  <svg
                    width="16" height="16" viewBox="0 0 24 24"
                    fill="none" strokeLinecap="round" strokeLinejoin="round"
                    stroke={`url(#${item.id})`} strokeWidth="2.8"
                    aria-hidden style={{ flexShrink: 0 }}
                  >
                    <defs>
                      <linearGradient id={item.id} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#6b4fff" />
                        <stop offset="100%" stopColor="#7b35b0" />
                      </linearGradient>
                    </defs>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  {item.text}
                </span>
              ))}
            </div>
          </div>
        </ScrollReveal>

        {/* Cards de plano */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-3xl">
          {PLANS.map((plan, idx) => (
            <ScrollReveal key={plan.id} delay={80 + idx * 70} scale={plan.highlighted}>
              <div
                className={`relative rounded-2xl p-6 flex flex-col gap-4 transition-all duration-300 ${
                  plan.highlighted ? 'md:scale-105' : 'border border-border bg-surface hover:border-accent/20'
                }`}
                style={plan.highlighted
                  ? {
                      background: 'linear-gradient(180deg, #f0eeff 0%, #ffffff 100%)',
                      border: '1.5px solid rgba(107,79,255,0.35)',
                      boxShadow: '0 20px 60px rgba(107,79,255,0.18), 0 6px 20px rgba(0,0,0,0.08)',
                    }
                  : { boxShadow: '0 4px 20px rgba(107,79,255,0.08), 0 1px 6px rgba(0,0,0,0.05)' }}
              >
                {plan.tag && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span
                      className="inline-block text-xs font-bold px-3 py-1 rounded-full text-white whitespace-nowrap"
                      style={{ background: 'var(--color-accent)' }}
                    >
                      {plan.tag}
                    </span>
                  </div>
                )}

                {/* Nome */}
                <div className="flex items-center gap-3 pt-1">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: plan.highlighted ? 'rgba(107,79,255,0.12)' : 'rgba(107,79,255,0.07)' }}
                  >
                    <Icon
                      name={plan.highlighted ? 'Sparkles' : 'Zap'}
                      size={18}
                      strokeWidth={2.1}
                      className="text-accent"
                    />
                  </div>
                  <div>
                    <p className="font-bold text-dark text-base" style={{ fontFamily: 'var(--font-family-display)' }}>
                      {plan.name}
                    </p>
                    <p className="text-xs text-muted leading-snug">{plan.description}</p>
                  </div>
                </div>

                {/* Preço */}
                <div className="flex items-baseline gap-0.5">
                  <span className="text-4xl font-black text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                    {plan.price}
                  </span>
                  <span className="text-sm text-muted font-medium ml-1">{plan.period}</span>
                </div>

                {/* Features */}
                <ul className="flex flex-col gap-2 flex-grow">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <Icon name="CheckCircle2" size={15} strokeWidth={2.2} className="mt-0.5 shrink-0 text-success" />
                      <span className="text-dark/80">{f}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <button
                  disabled={plan.id === 'pro' && proLoading}
                  onClick={plan.id === 'pro' ? handlePro : () => router.push('/login?tab=register')}
                  className={`relative overflow-hidden group w-full mt-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed ${
                    plan.highlighted
                      ? 'text-white shadow-sm hover:shadow-md'
                      : 'border border-border hover:border-accent/30 bg-white text-dark'
                  }`}
                  style={plan.highlighted ? { background: 'var(--color-accent)' } : undefined}
                >
                  <span
                    aria-hidden
                    className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-500 skew-x-12 pointer-events-none"
                    style={{ background: plan.highlighted ? 'rgba(255,255,255,0.15)' : 'rgba(107,79,255,0.08)' }}
                  />
                  <span className="relative z-10">
                    {plan.id === 'pro' && proLoading ? 'Aguarde...' : plan.cta}
                  </span>
                </button>
              </div>
            </ScrollReveal>
          ))}
        </div>


      </div>
    </section>
  );
}
