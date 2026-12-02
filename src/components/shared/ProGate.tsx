'use client';

import Link from 'next/link';
import { Icon } from '@/components/shared/Icon';

interface ProGateProps {
  feature: string;
  description?: string;
}

export function ProGate({ feature, description }: ProGateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-up">
      <div
        className="w-20 h-20 rounded-3xl flex items-center justify-center mb-6"
        style={{ background: 'linear-gradient(135deg, rgba(107,79,255,0.15), rgba(107,79,255,0.05))', border: '1px dashed rgba(107,79,255,0.3)' }}
      >
        <Icon name="Star" size={34} strokeWidth={1.4} className="text-accent/70" />
      </div>

      <h2 className="text-2xl font-bold text-dark mb-2" style={{ fontFamily: 'var(--font-family-display)' }}>
        {feature} é exclusivo do Pro
      </h2>

      <p className="text-sm text-muted max-w-sm mb-8 leading-relaxed">
        {description ?? `Assine o plano Pro para acessar ${feature} e aproveitar todas as ferramentas de IA do CV Striker.`}
      </p>

      <Link
        href="/dashboard/subscription"
        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 hover:-translate-y-px active:scale-[0.98]"
        style={{ background: 'var(--gradient-cta)' }}
      >
        <Icon name="Star" size={14} strokeWidth={2.5} />
        Assinar Pro — R$19,90/mês
      </Link>

      <p className="mt-3 text-xs text-muted">Cancele quando quiser. Sem fidelidade.</p>
    </div>
  );
}
