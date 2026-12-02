'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/shared/Icon';
import { MatchRecord, LinkedInSnapshotResponse } from '@/lib/types';
import { track } from '@/lib/analytics';

interface Props {
  resumeCount: number | null;
  history: MatchRecord[];
  linkedinSnapshot: LinkedInSnapshotResponse | null;
  loading: boolean;
}

// TODO backend: etapas 4 e 5 usam localStorage como fallback.
// Quando a API expuser esses eventos, substituir pelas flags do servidor.
function readLocalMilestones() {
  if (typeof window === 'undefined') return { improvementApplied: false, cvDownloaded: false };
  return {
    improvementApplied: localStorage.getItem('cvstriker:milestone:improvement_applied') === 'true',
    cvDownloaded: localStorage.getItem('cvstriker:milestone:cv_downloaded') === 'true',
  };
}

export function ProfileCompletionCard({ resumeCount, history, linkedinSnapshot, loading }: Props) {
  const [localMilestones, setLocalMilestones] = useState({ improvementApplied: false, cvDownloaded: false });
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setLocalMilestones(readLocalMilestones());
    setDismissed(sessionStorage.getItem('cvstriker:profile_complete_dismissed') === 'true');
  }, []);

  const mostRecentMatchId = useMemo(() => {
    if (history.length === 0) return null;
    return [...history].sort(
      (a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime(),
    )[0].matchId;
  }, [history]);

  const steps = useMemo(() => [
    {
      id: 'resume',
      label: 'Currículo criado',
      cta: 'Criar currículo',
      href: '/dashboard/curriculos',
      done: (resumeCount ?? 0) > 0,
    },
    {
      id: 'analysis',
      label: 'Primeira análise feita',
      cta: 'Analisar uma vaga',
      href: '/dashboard/analisar',
      done: history.length > 0,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn conectado',
      cta: 'Conectar LinkedIn',
      href: '/dashboard/linkedin/import',
      done: linkedinSnapshot !== null,
    },
    {
      id: 'improvement',
      label: 'Melhoria aplicada no currículo',
      cta: 'Aplicar melhoria',
      href: mostRecentMatchId ? `/dashboard/historico/${mostRecentMatchId}` : '/dashboard/historico',
      // TODO backend: marcar via evento do servidor quando disponível
      done: localMilestones.improvementApplied,
    },
    {
      id: 'download',
      label: 'Currículo baixado em PDF',
      cta: 'Abrir CV Builder',
      href: mostRecentMatchId ? `/dashboard/historico/${mostRecentMatchId}/cv-builder` : '/dashboard/historico',
      // TODO backend: marcar via evento do servidor quando disponível
      done: localMilestones.cvDownloaded,
    },
  ], [resumeCount, history.length, linkedinSnapshot, mostRecentMatchId, localMilestones]);

  const completedCount = steps.filter((s) => s.done).length;
  const allDone = completedCount === steps.length;
  const progressPct = Math.round((completedCount / steps.length) * 100);

  // Ocultar enquanto dados ainda carregam (evita flash de progresso falso)
  if (loading || resumeCount === null) return null;

  // Estado de conclusão: compacto e dismissível por sessão
  if (allDone) {
    if (dismissed) return null;
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-success/25 bg-success/5 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Icon name="CircleCheck" size={18} strokeWidth={2} className="shrink-0 text-success" />
          <p className="text-sm font-semibold text-dark">
            Tudo pronto. Agora é só continuar analisando e refinando.
          </p>
        </div>
        <button
          type="button"
          aria-label="Fechar"
          onClick={() => {
            sessionStorage.setItem('cvstriker:profile_complete_dismissed', 'true');
            setDismissed(true);
          }}
          className="shrink-0 rounded-lg p-1 text-muted transition-colors hover:text-dark"
        >
          <Icon name="X" size={14} strokeWidth={2.5} />
        </button>
      </div>
    );
  }

  const nextStep = steps.find((s) => !s.done);

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      {/* Cabeçalho */}
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <p className="font-bold leading-snug text-dark">
            Complete sua base para melhorar suas chances
          </p>
          <p className="mt-0.5 text-xs text-muted leading-relaxed">
            Quanto mais completo estiver seu perfil, mais útil fica a análise.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-accent/10 px-2.5 py-1 text-[11px] font-black tabular-nums text-accent">
          {completedCount}/{steps.length}
        </span>
      </div>

      {/* Barra de progresso */}
      <div
        className="mb-4 h-1.5 overflow-hidden rounded-full bg-border"
        role="progressbar"
        aria-valuenow={completedCount}
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-label={`${completedCount} de ${steps.length} etapas concluídas`}
      >
        <div
          className="h-full rounded-full bg-accent transition-all duration-700"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Etapas */}
      <div className="flex flex-col gap-2">
        {steps.map((step, idx) => (
          <div key={step.id} className="flex items-center gap-3">
            <div
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black transition-colors ${
                step.done ? 'bg-success/10 text-success' : 'bg-surface-muted text-muted ring-1 ring-border'
              }`}
            >
              {step.done ? (
                <Icon name="Check" size={12} strokeWidth={3} />
              ) : (
                <span>{idx + 1}</span>
              )}
            </div>

            <span
              className={`flex-1 text-sm ${
                step.done ? 'text-dark/40 line-through decoration-dark/20' : 'font-medium text-dark'
              }`}
            >
              {step.label}
            </span>

            {/* Só o próximo CTA aparece — evita sobrecarga visual */}
            {!step.done && step.id === nextStep?.id && (
              <Link
                href={step.href}
                onClick={() =>
                  track('profile_completion_cta_clicked', {
                    step: step.id,
                    completed: completedCount,
                  })
                }
                className="shrink-0 rounded-lg border border-accent/30 bg-accent/5 px-2.5 py-1 text-[11px] font-bold text-accent transition-colors hover:bg-accent/10"
              >
                {step.cta}
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
