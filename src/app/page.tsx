'use client';

import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/landing/Navbar';
import { Hero } from '@/components/landing/Hero';
import { StatsSection } from '@/components/landing/StatsSection';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { TemplatesSection } from '@/components/landing/TemplatesSection';
import { FeatureCarousel } from '@/components/landing/FeatureCarousel';
import { DemoSection } from '@/components/landing/DemoSection';
import { TestimonialsSection } from '@/components/landing/TestimonialsSection';
import { CompaniesSection } from '@/components/landing/CompaniesSection';
import { FaqSection } from '@/components/landing/FaqSection';
import { Footer } from '@/components/landing/Footer';
import { ScrollReveal } from '@/components/shared/ScrollReveal';

export default function Home() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-bg">
      {/* Blobs da landing, escondidos no mobile para preservar legibilidade */}
      <div className="blob blob-1 hidden sm:block" />
      <div className="blob blob-2 hidden sm:block" />
      <div className="blob blob-3 hidden lg:block" />

      <div className="relative z-10">
        <Navbar />

        {/* Flow: Hero -> Stats -> How It Works -> Features -> Demo -> Testimonials -> FAQ -> CTA */}

        <Hero />
        <CompaniesSection />
        <StatsSection />
        <HowItWorks />
        <TemplatesSection />
        <FeatureCarousel />
        <DemoSection />
        <TestimonialsSection />

        <FaqSection />

        {/* Final CTA */}
        <section className="py-20 md:py-28 px-4 max-w-4xl mx-auto">
          <ScrollReveal scale>
            <div
              className="relative rounded-2xl px-8 py-16 text-center text-white overflow-hidden"
              style={{ background: 'var(--color-dark)', boxShadow: '0 32px 80px rgba(107,79,255,0.28), 0 8px 32px rgba(0,0,0,0.20)' }}
            >
              {/* Dot grid overlay */}
              <svg
                aria-hidden
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{ opacity: 0.06 }}
              >
                <defs>
                  <pattern id="cta-dots" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                    <circle cx="1.5" cy="1.5" r="1.5" fill="white" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#cta-dots)" />
              </svg>

              {/* Ambient glow top-left */}
              <div
                aria-hidden
                className="absolute -top-24 -left-24 w-72 h-72 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.10) 0%, transparent 70%)' }}
              />
              {/* Ambient glow bottom-right */}
              <div
                aria-hidden
                className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(107,79,255,0.5) 0%, transparent 70%)' }}
              />

              {/* Content */}
              <div className="relative z-10">
                <span className="text-xs font-bold uppercase tracking-widest text-white/55 mb-4 block">
                  Comece agora
                </span>
                <h2
                  className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 max-w-xl mx-auto leading-tight"
                  style={{ fontFamily: 'var(--font-family-display)' }}
                >
                  Seu currículo enfrenta centenas de filtros antes de chegar num humano
                </h2>
                <p className="mb-8 text-white/75 text-base sm:text-lg max-w-md mx-auto leading-relaxed">
                  Cadastre seu currículo uma vez. Para cada vaga, receba uma versão adaptada com as keywords certas — pronta para baixar. E ainda otimize seu perfil no LinkedIn para aparecer nas buscas dos recrutadores.
                </p>

                {/* Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 justify-center items-stretch sm:items-center max-w-xs sm:max-w-none mx-auto">
                  <button
                    onClick={() => router.push('/login?tab=register')}
                    className="relative overflow-hidden group inline-flex items-center justify-center font-semibold text-base px-8 py-3.5 rounded-xl transition-all duration-150 shadow-md hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
                    style={{ background: '#fff', color: 'var(--color-accent)' }}
                  >
                    <span aria-hidden className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-500 skew-x-12 pointer-events-none" style={{ background: 'rgba(107,79,255,0.10)' }} />
                    <span className="relative z-10">Começar grátis</span>
                  </button>
                  <button
                    onClick={() => router.push('/login')}
                    className="relative overflow-hidden group inline-flex items-center justify-center font-semibold text-base px-8 py-3.5 rounded-xl border transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
                    style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'rgba(255,255,255,0.30)' }}
                  >
                    <span aria-hidden className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-500 skew-x-12 pointer-events-none" style={{ background: 'rgba(255,255,255,0.12)' }} />
                    <span className="relative z-10">Já tenho conta</span>
                  </button>
                </div>

              </div>
            </div>
          </ScrollReveal>
        </section>
      </div>

      <Footer />
    </main>
  );
}
