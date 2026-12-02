'use client';

import { createContext, useContext, useState, useCallback } from 'react';

export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  targetSelector?: string;
  placement: 'right' | 'left' | 'bottom' | 'top' | 'center';
  stepLabel?: string;
  navigateTo?: string;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  // ── Welcome ───────────────────────────────────────────────────────────────
  {
    id: 'welcome',
    title: 'Bem-vindo ao CV Striker!',
    description: 'Vou te mostrar o fluxo em 5 passos rápidos. Pode fechar quando quiser.',
    placement: 'center',
  },

  // ── Currículos ────────────────────────────────────────────────────────────
  {
    id: 'curriculos-nav',
    title: 'Seus currículos',
    description: 'Tudo começa aqui. Importe um PDF ou crie do zero. Mantenha versões diferentes para tipos distintos de vaga.',
    targetSelector: '[data-tutorial="nav-curriculos"]',
    placement: 'right',
    stepLabel: '1 de 5',
    navigateTo: '/dashboard/curriculos',
  },
  {
    id: 'curriculos-btn',
    title: 'Adicione seu currículo',
    description: 'Clique aqui para criar o primeiro. Você pode ter até 3 versões cadastradas.',
    targetSelector: '[data-tutorial="btn-novo-curriculo"]',
    placement: 'bottom',
    stepLabel: '2 de 5',
  },

  // ── Analisar ──────────────────────────────────────────────────────────────
  {
    id: 'analisar-nav',
    title: 'Analise vagas',
    description: 'Com o currículo pronto, analise qualquer vaga. Você recebe score de compatibilidade, keywords que faltam e sugestões.',
    targetSelector: '[data-tutorial="nav-analisar"]',
    placement: 'right',
    stepLabel: '3 de 5',
    navigateTo: '/dashboard/analisar',
  },
  {
    id: 'analisar-textarea',
    title: 'Cole a descrição aqui',
    description: 'Copie a descrição completa da vaga e cole neste campo. Quanto mais detalhada, mais precisa a análise.',
    targetSelector: '[data-tutorial="input-job-description"]',
    placement: 'right',
    stepLabel: '4 de 5',
  },

  // ── Histórico ─────────────────────────────────────────────────────────────
  {
    id: 'historico-nav',
    title: 'Histórico de análises',
    description: 'Toda vaga analisada fica aqui. Arquive as que não te interessam mais — elas continuam acessíveis na aba Arquivados.',
    targetSelector: '[data-tutorial="nav-historico"]',
    placement: 'right',
    stepLabel: '5 de 5',
    navigateTo: '/dashboard/historico',
  },

  // ── Done ──────────────────────────────────────────────────────────────────
  {
    id: 'done',
    title: 'Tudo certo!',
    description: 'Comece criando seu currículo. O score vai mostrar exatamente onde você perde pontos nos filtros automáticos de RH.',
    placement: 'center',
    navigateTo: '/dashboard/curriculos',
  },
];

export const TUTORIAL_STORAGE_KEY = 'cvstriker_tutorial_v1';

interface TutorialContextValue {
  isActive: boolean;
  currentStep: TutorialStep | null;
  stepIndex: number;
  totalSteps: number;
  start: () => void;
  next: () => void;
  skip: () => void;
}

const TutorialContext = createContext<TutorialContextValue | null>(null);

export function TutorialProvider({ children }: { children: React.ReactNode }) {
  const [active, setActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  const complete = useCallback(() => {
    setActive(false);
    setStepIndex(0);
    if (typeof window !== 'undefined') {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, 'done');
    }
  }, []);

  const start = useCallback(() => {
    if (typeof window !== 'undefined') {
      if (localStorage.getItem(TUTORIAL_STORAGE_KEY) === 'done') return;
    }
    setStepIndex(0);
    setActive(true);
  }, []);

  const next = useCallback(() => {
    setStepIndex((prev) => {
      const n = prev + 1;
      if (n >= TUTORIAL_STEPS.length) {
        complete();
        return prev;
      }
      return n;
    });
  }, [complete]);

  const skip = useCallback(() => { complete(); }, [complete]);

  const currentStep = active ? (TUTORIAL_STEPS[stepIndex] ?? null) : null;

  return (
    <TutorialContext.Provider value={{ isActive: active, currentStep, stepIndex, totalSteps: TUTORIAL_STEPS.length, start, next, skip }}>
      {children}
    </TutorialContext.Provider>
  );
}

export function useTutorial() {
  const ctx = useContext(TutorialContext);
  if (!ctx) throw new Error('useTutorial must be used within TutorialProvider');
  return ctx;
}
