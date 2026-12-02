import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_URL, sitePath } from '@/lib/site-url';
import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';
import { Button } from '@/components/shared/Button';

export const metadata: Metadata = {
  title: 'Planos e preços | CV Striker',
  description:
    'Conheça os planos do CV Striker. Comece grátis com análises ilimitadas ou assine o Pro por R$19,90/mês para melhorias com IA, traduções e Biblioteca de CVs.',
  keywords:
    'CV Striker planos, plano mensal currículo, análise ATS currículo preço, biblioteca de currículos, melhorias currículo IA',
  alternates: { canonical: sitePath('/pricing') },
  openGraph: {
    title: 'Planos e preços | CV Striker',
    description:
      'Plano grátis com análises ilimitadas. Pro mensal por R$19,90 para melhorias com IA e variações de currículo.',
    url: sitePath('/pricing'),
    type: 'website',
    siteName: 'CV Striker',
    locale: 'pt_BR',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Planos e preços | CV Striker',
    description: 'Plano grátis com análises ilimitadas. Pro mensal por R$19,90/mês.',
  },
};

const plans = [
  {
    name: 'Gratuito',
    price: 'R$0',
    period: '/mês',
    description: 'Para validar o produto com seu currículo real antes de pagar.',
    cta: 'Criar conta grátis',
    href: '/login?tab=register',
    features: [
      'Currículo Base + 1 variação ativa',
      'Análises de vaga ilimitadas',
      '3 melhorias de currículo com IA por mês',
      'Busca de vagas gratuita',
    ],
  },
  {
    name: 'Pro',
    price: 'R$19,90',
    period: '/mês',
    description: 'Para quem quer manter versões estratégicas do currículo por cargo, área ou idioma.',
    cta: 'Assinar Pro mensal',
    href: '/login?tab=register',
    highlighted: true,
    features: [
      '30 melhorias de currículo com IA por mês',
      'LinkedIn com IA ilimitado',
      'Traduções para inglês e espanhol',
      'Currículo Base + até 5 variações ativas',
      'Ranking para escolher o melhor CV por vaga',
    ],
  },
  {
    name: 'Empresa',
    price: 'Sob consulta',
    period: '',
    description: 'Para times, comunidades, mentorias e operações de carreira.',
    cta: 'Falar com a gente',
    href: 'mailto:contato@example.com',
    features: [
      'Planos para times e grupos',
      'Relatórios e acompanhamento de uso',
      'Onboarding assistido',
      'Condições comerciais personalizadas',
    ],
  },
];

const faq = [
  {
    q: 'O plano Pro inclui análises ilimitadas?',
    a: 'Sim. As análises de vaga são ilimitadas nos dois planos. O que diferencia o Pro são as 30 melhorias mensais de currículo com IA, LinkedIn ilimitado, traduções e até 5 variações na Biblioteca.',
  },
  {
    q: 'Posso cancelar a qualquer momento?',
    a: 'Sim. O cancelamento é feito em 1 clique no portal Stripe e o acesso Pro continua até o fim do período já pago. Não há multa nem cobrança proporcional.',
  },
  {
    q: 'O que acontece com meus dados se eu cancelar?',
    a: 'Nada se perde. O Currículo Base, o histórico de análises e as variações ficam salvos na conta gratuita — você só perde a capacidade de criar mais variações além do limite Free.',
  },
  {
    q: 'Preciso de cartão para começar?',
    a: 'Não. A conta gratuita não pede cartão e inclui análises ilimitadas com 3 melhorias de IA por mês.',
  },
];

const softwareAppLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'CV Striker',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  description:
    'Plataforma de análise ATS, busca de vagas e Biblioteca de CVs com IA para o mercado brasileiro.',
  url: SITE_URL,
  offers: [
    { '@type': 'Offer', priceCurrency: 'BRL', price: '0', name: 'Gratuito' },
    { '@type': 'Offer', priceCurrency: 'BRL', price: '19.90', name: 'Pro mensal' },
  ],
};

export default function PricingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppLd) }}
      />

      <main className="min-h-screen bg-bg">
        <Navbar />

        <div className="mx-auto max-w-6xl px-4 pb-24 pt-32 sm:pt-36">
          <nav className="mb-8 text-xs text-muted" aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5">
              <li>
                <Link href="/" className="transition-colors hover:text-dark">
                  Início
                </Link>
              </li>
              <li aria-hidden>›</li>
              <li className="font-medium text-dark">Planos</li>
            </ol>
          </nav>

          <section className="mb-12 max-w-3xl">
            <span className="inline-flex rounded-full border border-accent/15 bg-accent/8 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-accent">
              Planos mensais
            </span>
            <h1
              className="mt-5 text-3xl font-bold leading-tight text-dark sm:text-5xl"
              style={{ fontFamily: 'var(--font-family-display)' }}
            >
              Comece grátis com análises ilimitadas. Evolua quando precisar.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted">
              Analisar vagas é grátis e sem limite nos dois planos. O Pro entra quando você quer que a IA
              reescreva o currículo por vaga, traduza para outros idiomas e mantenha até 5 variações prontas na Biblioteca.
            </p>
          </section>

          <section className="mb-16 grid gap-5 lg:grid-cols-3" aria-label="Planos">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`relative rounded-2xl border p-6 ${
                  plan.highlighted
                    ? 'border-accent/45 bg-accent/8 shadow-xl shadow-accent/10'
                    : 'border-border bg-surface'
                }`}
              >
                {plan.highlighted && (
                  <span className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-1 text-xs font-bold text-white">
                    Recomendado
                  </span>
                )}

                <p className="font-bold text-dark">{plan.name}</p>
                <div className="mt-5 flex items-end gap-1">
                  <span
                    className="text-4xl font-black text-dark"
                    style={{ fontFamily: 'var(--font-family-display)' }}
                  >
                    {plan.price}
                  </span>
                  {plan.period && <span className="pb-1 text-sm text-muted">{plan.period}</span>}
                </div>
                <p className="mt-3 min-h-[48px] text-sm leading-relaxed text-muted">{plan.description}</p>

                <ul className="mt-6 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-dark/80">
                      <span className="mt-0.5 font-bold text-success">✓</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <Link href={plan.href} className="mt-7 block">
                  <Button
                    size="lg"
                    variant={plan.highlighted ? 'primary' : 'secondary'}
                    className="w-full"
                  >
                    {plan.cta}
                  </Button>
                </Link>
              </div>
            ))}
          </section>

          <section className="mb-16" aria-labelledby="faq-heading">
            <h2 id="faq-heading" className="mb-6 text-xl font-bold text-dark">
              Perguntas frequentes
            </h2>
            <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
              {faq.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 text-sm font-semibold text-dark transition-colors hover:bg-surface-muted sm:text-base">
                    {item.q}
                    <span
                      aria-hidden
                      className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
                    >
                      ▾
                    </span>
                  </summary>
                  <div className="px-6 pb-5 text-sm leading-relaxed text-muted">{item.a}</div>
                </details>
              ))}
            </div>
          </section>

          <section
            className="rounded-2xl border border-accent/15 bg-accent/8 px-6 py-8 sm:px-10 sm:py-10"
            aria-labelledby="cta-pricing-heading"
          >
            <h2
              id="cta-pricing-heading"
              className="mb-3 text-2xl font-bold text-dark"
              style={{ fontFamily: 'var(--font-family-display)' }}
            >
              Comece com seu Currículo Base e evolua quando fizer sentido
            </h2>
            <p className="mb-6 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              A conta grátis já permite testar a análise com vagas reais. Quando você quiser montar variações
              por objetivo profissional, o Pro mensal libera a Biblioteca completa.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/login?tab=register">
                <Button size="lg" className="w-full sm:w-auto">Criar conta grátis</Button>
              </Link>
              <Link href="/login">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  Já tenho conta
                </Button>
              </Link>
            </div>
          </section>
        </div>

        <Footer />
      </main>
    </>
  );
}
