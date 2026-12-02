'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/shared/Icon';
import { MatchRecord } from '@/lib/types';
import { track } from '@/lib/analytics';

interface Props {
  matchId: string;
  currentScore: number;
  history: MatchRecord[];
}

type MilestoneType = 'first_above_70' | 'personal_record' | 'big_jump';

interface Milestone {
  type: MilestoneType;
  heading: string;
  body: string;
}

function detectMilestone(
  matchId: string,
  currentScore: number,
  history: MatchRecord[],
): Milestone | null {
  const others = history.filter((m) => m.matchId !== matchId);
  const previousScores = others.map((m) => m.overallScore);

  const previousByDate = [...others].sort(
    (a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime(),
  );
  const lastBefore = previousByDate[0];

  // 1. Primeiro score acima de 70 (localStorage — persiste entre sessões)
  const key70 = 'cvstriker:milestone:first_above_70';
  if (
    localStorage.getItem(key70) !== 'true' &&
    currentScore >= 70 &&
    previousScores.every((s) => s < 70)
  ) {
    localStorage.setItem(key70, 'true');
    return {
      type: 'first_above_70',
      heading: 'Primeiro score acima de 70. Boa evolução.',
      body: 'Veja as keywords que ainda faltam e ajuste o currículo antes de se candidatar.',
    };
  }

  // 2. Novo recorde pessoal (sessionStorage — reinicia com a sessão)
  const keyRecord = `cvstriker:session:record_shown:${matchId}`;
  if (
    sessionStorage.getItem(keyRecord) !== 'true' &&
    previousScores.length > 0 &&
    currentScore > Math.max(...previousScores)
  ) {
    sessionStorage.setItem(keyRecord, 'true');
    return {
      type: 'personal_record',
      heading: `Novo recorde pessoal: ${currentScore} pontos.`,
      body: 'Revise as keywords faltando e baixe o currículo atualizado para esta vaga.',
    };
  }

  // 3. Salto de 10+ pontos em relação à análise imediatamente anterior
  if (lastBefore && currentScore - lastBefore.overallScore >= 10) {
    const keyJump = `cvstriker:session:jump_shown:${matchId}`;
    if (sessionStorage.getItem(keyJump) !== 'true') {
      const delta = currentScore - lastBefore.overallScore;
      sessionStorage.setItem(keyJump, 'true');
      return {
        type: 'big_jump',
        heading: `Seu score subiu ${delta} pontos nesta vaga.`,
        body: 'Continue ajustando as keywords para maximizar a compatibilidade.',
      };
    }
  }

  return null;
}

export function MilestoneBanner({ matchId, currentScore, history }: Props) {
  const [milestone, setMilestone] = useState<Milestone | null>(null);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    if (history.length === 0) return;
    const detected = detectMilestone(matchId, currentScore, history);
    if (!detected) return;
    setMilestone(detected);
    setVisible(true);
    track('milestone_banner_shown', { type: detected.type, score: currentScore });
  }, [matchId, currentScore, history]);

  if (!visible || !milestone) return null;

  function dismiss() {
    setVisible(false);
    track('milestone_banner_dismissed', { type: milestone!.type });
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-accent/25 bg-accent/5 px-4 py-3.5"
      style={
        reducedMotion
          ? undefined
          : { animation: 'fadeUpIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both' }
      }
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-accent/10">
          <Icon name="Trophy" size={15} strokeWidth={2} className="text-accent" aria-hidden />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-dark">{milestone.heading}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            {milestone.body}{' '}
            <Link
              href={`/dashboard/historico/${matchId}`}
              onClick={() => document.querySelector<HTMLButtonElement>('[data-tab="melhorar"]')?.click()}
              className="font-semibold text-accent underline-offset-2 hover:underline"
            >
              Ver sugestões →
            </Link>
          </p>
        </div>

        <button
          type="button"
          aria-label="Fechar"
          onClick={dismiss}
          className="shrink-0 rounded-lg p-1 text-muted transition-colors hover:text-dark"
        >
          <Icon name="X" size={14} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
