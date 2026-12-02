'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/shared/Button';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { TypingText } from '@/components/shared/TypingText';
import { useAuth } from '@/hooks/useAuth';

const KEYWORD_TRACK = [
  'Liderança técnica',
  'PostgreSQL',
  'Product Designer',
  'Figma',
  'design system',
  'Pleno Frontend',
  'React',
  'TypeScript',
  'acessibilidade',
  'Java',
  'Spring Boot',
  'AWS',
  'SQL',
  'liderança',
  'inglês',
  'gestão de projetos',
  'atendimento ao cliente',
  'Excel avançado',
  'Power BI',
  'vendas consultivas',
  'análise financeira',
  'CRM',
  'marketing digital',
  'social media',
  'logística',
  'compras',
  'customer success',
  'recrutamento',
  'people analytics',
  'gestão operacional',
  'planejamento estratégico',
  'relatórios gerenciais',
  'negociação',
  'B2B',
  'e-commerce',
];

function KeywordRail({ items, delay = 0 }: { items: string[]; delay?: number }) {
  const railItems = [...items, ...items];

  return (
    <div className="relative -my-3 w-full overflow-hidden py-3 whitespace-nowrap">
      <div className="hero-keyword-track" style={{ animationDelay: `${delay}ms` }}>
        {railItems.map((item, index) => {
          const isAccent = index % 5 === 1 || index % 7 === 3;

          return (
            <span
              key={`${item}-${index}`}
              className={`inline-flex min-h-9 shrink-0 cursor-default items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-[12px] font-semibold leading-none backdrop-blur-sm transition-[background-color,border-color,box-shadow,color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-accent/30 hover:bg-white hover:text-accent hover:shadow-[0_10px_22px_rgba(107,79,255,0.14)] ${
                isAccent
                  ? 'border-accent/20 bg-accent/10 text-accent'
                  : 'border-dark/10 bg-white/75 text-dark/70'
              }`}
            >
              <span className="text-[10px] font-black text-accent/80">+</span>
              {item}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function Hero() {
  const router = useRouter();
  const { user, isReady } = useAuth();

  return (
    <section className="relative overflow-hidden">
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ opacity: 0.11 }}
      >
        <defs>
          <pattern id="hero-grid" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--color-accent)" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-grid)" />
      </svg>

      <div
        aria-hidden
        className="absolute left-1/2 top-18 h-72 w-72 -translate-x-1/2 rounded-full blur-3xl sm:top-24"
        style={{
          background:
            'radial-gradient(circle, rgba(166,230,0,0.19) 0%, rgba(166,230,0,0) 72%)',
        }}
      />
      <div
        aria-hidden
        className="absolute right-0 top-24 h-80 w-80 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(107,79,255,0.14) 0%, rgba(107,79,255,0) 78%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-28 sm:pt-32 lg:pb-20 lg:pt-38">
        <div className="mx-auto max-w-5xl text-center">
          <h1
            className="mx-auto max-w-5xl text-4xl font-bold leading-[0.94] tracking-[-0.05em] text-dark sm:text-6xl lg:text-[5.35rem]"
            style={{ fontFamily: 'var(--font-family-display)' }}
          >
            <ScrollReveal delay={80}>
              <span className="block">Pare de mandar</span>
            </ScrollReveal>

            <ScrollReveal delay={160}>
              <span className="block">
                o{' '}
                <span className="relative inline-block px-[0.16em]">
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-[0.08em] top-[0.22em] rounded-[0.18em]"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(166,230,0,0.92) 0%, rgba(200,255,91,0.96) 100%)',
                    }}
                  />
                  <span className="relative z-10">mesmo currículo</span>
                </span>
              </span>
            </ScrollReveal>

            <ScrollReveal delay={240}>
              <span className="block">
                pra{' '}
                <span className="inline-block min-h-[1.08em] align-baseline font-black text-accent">
                  <TypingText text="vagas diferentes." speed={34} delay={620} />
                </span>
              </span>
            </ScrollReveal>
          </h1>

          <ScrollReveal delay={320}>
            <p className="mx-auto mt-7 max-w-3xl text-base leading-relaxed text-muted sm:text-lg">
              Cole a vaga, suba seu currículo e receba uma versão adaptada para aquele
              processo.
              <strong className="text-dark"> Sem inventar nada</strong> — só reorganizando
              melhor o que você já tem.
            </p>
          </ScrollReveal>

          <ScrollReveal delay={420}>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              {isReady && user ? (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => router.push('/dashboard')}
                    className="min-w-[12rem]"
                  >
                    Ir para o dashboard
                  </Button>
                  <span className="text-sm font-medium text-text-light">
                    Continue de onde parou e acompanhe suas análises
                  </span>
                </>
              ) : (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => router.push('/login?tab=register')}
                    className="min-w-[12rem]"
                  >
                    Analisar grátis
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => router.push('/login')}
                    className="min-w-[10.5rem]"
                  >
                    Já tenho conta
                  </Button>
                </>
              )}
            </div>
          </ScrollReveal>

          {/* Vagas CTA */}
          <ScrollReveal delay={480}>
            <div className="mt-5 flex items-center justify-center gap-2">
              <span className="text-sm text-muted/70">ou</span>
              <Link
                href="/vagas"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent/80 transition-colors group"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                explore vagas abertas agora
                <svg className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 16 16">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </Link>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={500}>
            <div className="mt-11">
              <div className="relative overflow-hidden py-6">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-24"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(247,245,252,1) 0%, rgba(247,245,252,0) 100%)',
                  }}
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-24"
                  style={{
                    background:
                      'linear-gradient(270deg, rgba(247,245,252,1) 0%, rgba(247,245,252,0) 100%)',
                  }}
                />

                <KeywordRail items={KEYWORD_TRACK} delay={-900} />
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
