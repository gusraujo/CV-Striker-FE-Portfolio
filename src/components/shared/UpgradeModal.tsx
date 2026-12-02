'use client';

import { useRouter } from 'next/navigation';
import { Modal } from '@/components/shared/Modal';
import { Button } from '@/components/shared/Button';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  variant?: 'analysis' | 'plan' | 'credits';
}

const CONTENT = {
  analysis: {
    icon: '📊',
    title: 'Limite de análises atingido',
    body: 'Você usou todas as análises disponíveis este mês. Assine o Pro para 30 análises mensais.',
    features: [
      '30 análises de vaga por mês',
      'Score ATS, gaps e sugestões priorizadas',
      'Currículos adaptados por cargo e idioma',
    ],
    cta: 'Ver plano mensal',
  },
  credits: {
    icon: '📊',
    title: 'Limite de análises atingido',
    body: 'Você usou todas as análises disponíveis este mês. Assine o Pro para 30 análises mensais.',
    features: [
      '30 análises de vaga por mês',
      'Score ATS, gaps e sugestões priorizadas',
      'Currículos adaptados por cargo e idioma',
    ],
    cta: 'Ver plano mensal',
  },
  plan: {
    icon: 'CV',
    title: 'Limite de curriculos atingido',
    body: 'O plano gratuito permite o Curriculo Base. Para criar variacoes por vaga, area ou idioma, ative o Pro mensal.',
    features: [
      'Base + ate 4 variacoes ativas',
      'Ranking para escolher o melhor CV por vaga',
      'Sincronizacao das variacoes com o Base',
    ],
    cta: 'Ver plano mensal',
  },
} as const;

export function UpgradeModal({ isOpen, onClose, variant = 'analysis' }: UpgradeModalProps) {
  const router = useRouter();
  const content = CONTENT[variant];

  const handleCta = () => {
    onClose();
    router.push('/dashboard/subscription');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={content.title} size="sm">
      <div className="space-y-5">
        <div className="bg-accent/8 border border-accent/20 rounded-2xl p-5 text-center">
          <p className="text-3xl font-black mb-2 text-accent" aria-hidden>
            {content.icon}
          </p>
          <p className="font-semibold text-dark">{content.title}</p>
          <p className="text-sm text-muted mt-1">{content.body}</p>
        </div>

        <ul className="space-y-2">
          {content.features.map((feature) => (
            <li key={feature} className="flex items-center gap-2 text-sm">
              <span className="text-success font-bold">✓</span>
              <span className="text-dark/80">{feature}</span>
            </li>
          ))}
        </ul>

        <Button variant="primary" size="lg" className="w-full" onClick={handleCta}>
          {content.cta}
        </Button>
      </div>
    </Modal>
  );
}
