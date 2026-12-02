'use client';

import { useState } from 'react';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { GradientText } from '@/components/shared/GradientText';

const FAQS = [
  {
    q: 'Vou receber um currículo diferente para cada vaga?',
    a: 'Sim. Após a análise, o CV Builder gera uma variante do seu currículo com as keywords e linguagem daquela vaga específica — sem inventar cargos ou habilidades que você não tem. Você revisa, ajusta o que quiser e baixa em PDF. O mesmo currículo base gera versões distintas para cada processo seletivo em que está concorrendo.',
  },
  {
    q: 'Como funciona o score ATS? É diferente do score geral?',
    a: 'Sim. O score geral mede compatibilidade ampla (skills, experiência, formação). O score ATS foca especificamente em como um sistema de triagem automatizada leria seu CV: densidade de keywords, formatação e must-haves explícitos da vaga.',
  },
  {
    q: 'Funciona para qualquer área de atuação?',
    a: 'Funciona melhor para vagas com descrição detalhada de requisitos — TI, engenharia, finanças, RH, marketing. Para vagas com descrição genérica ou vaga curta, os resultados são menos precisos.',
  },
  {
    q: 'O CV Striker também ajuda com o perfil do LinkedIn?',
    a: 'Sim. A análise de LinkedIn avalia headline, seção Sobre, experiências e competências — e aponta quais termos inserir para aparecer em mais buscas de recrutadores. Os textos sugeridos são prontos para copiar e colar diretamente no perfil.',
  },
  {
    q: 'Meu currículo fica armazenado onde?',
    a: 'No banco de dados do CV Striker, com autenticação Firebase. Você pode deletar sua conta e todos os dados a qualquer momento. Os dados estão sujeitos à LGPD.',
  },
  {
    q: 'É realmente grátis para começar?',
    a: 'Sim. A conta gratuita não pede cartão e inclui análises de vaga ilimitadas, Currículo Base com 1 variação e 3 melhorias de currículo com IA por mês. Você só paga se quiser mais.',
  },
  {
    q: 'O que o plano Pro adiciona? Quanto custa?',
    a: 'R$19,90/mês, sem fidelidade. O Pro libera 30 melhorias de currículo com IA por mês, otimização de LinkedIn, traduções para inglês e espanhol e até 5 variações de currículo na Biblioteca. Cancela em 1 clique no portal Stripe, com acesso até o fim do período pago.',
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-border last:border-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-start justify-between gap-4 py-5 text-left cursor-pointer"
        aria-expanded={open}
      >
        <span className="font-semibold text-dark text-sm sm:text-base leading-snug">
          {q}
        </span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--color-muted)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 mt-1 transition-transform duration-300 ease-in-out"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
          aria-hidden
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Animated answer panel */}
      <div
        className="overflow-hidden transition-all duration-300"
        style={{
          maxHeight: open ? '300px' : '0px',
          opacity: open ? 1 : 0,
        }}
      >
        <p className="text-dark/60 text-sm leading-relaxed pb-5 pr-8">{a}</p>
      </div>
    </div>
  );
}

export function FaqSection() {
  return (
    <section id="faq" className="max-w-3xl mx-auto px-4 py-20 md:py-28">
      <ScrollReveal>
        <div className="text-center mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-accent mb-3 block">
            Dúvidas frequentes
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
            Perguntas que a gente <GradientText>recebe bastante</GradientText>
          </h2>
        </div>
      </ScrollReveal>

      <div className="bg-white rounded-2xl border border-border px-6" style={{ boxShadow: '0 4px 24px rgba(107,79,255,0.07), 0 1px 4px rgba(0,0,0,0.04)' }}>
        {FAQS.map((faq, idx) => (
          <ScrollReveal key={idx} delay={idx * 80}>
            <FaqItem q={faq.q} a={faq.a} />
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}
