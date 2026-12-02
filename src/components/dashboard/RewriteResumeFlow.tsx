'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiError, rewriteResume } from '@/lib/api';
import { getSafeErrorMessage } from '@/lib/error-messages';
import { ResumeVariant } from '@/lib/types';
import { Button } from '@/components/shared/Button';
import { Icon } from '@/components/shared/Icon';

// ── types ─────────────────────────────────────────────────────────────────────

type Phase = 'idle' | 'confirm' | 'loading' | 'result' | 'error';

interface RewriteResumeFlowProps {
  matchId: string;
  originalResume: ResumeVariant;
  jobTitle: string;
}

// ── constants ─────────────────────────────────────────────────────────────────

const LOADING_STAGES = [
  'Lendo os requisitos da vaga',
  'Identificando gaps críticos no currículo',
  'Reescrevendo seções com vocabulário da vaga',
  'Ajustando termos para maximizar compatibilidade ATS',
] as const;

const STAGE_DURATIONS = [1800, 2400, 3200, 1600];

// ── helpers ───────────────────────────────────────────────────────────────────


function detectChanges(original: ResumeVariant, rewritten: ResumeVariant): string[] {
  const changes: string[] = [];

  if (original.summary.trim() !== rewritten.summary.trim()) {
    changes.push('Resumo profissional reescrito com os termos da vaga');
  }

  const newTech = rewritten.skills.technical.filter(
    (s) => !original.skills.technical.includes(s),
  );
  if (newTech.length > 0) {
    const preview = newTech.slice(0, 3).join(', ') + (newTech.length > 3 ? ` e mais ${newTech.length - 3}` : '');
    changes.push(
      `${newTech.length} skill${newTech.length > 1 ? 's' : ''} técnica${newTech.length > 1 ? 's' : ''} adicionada${newTech.length > 1 ? 's' : ''}: ${preview}`,
    );
  }

  let rewrittenExpCount = 0;
  rewritten.experiences.forEach((exp, i) => {
    const orig = original.experiences[i];
    if (orig && JSON.stringify(exp.description) !== JSON.stringify(orig.description)) {
      rewrittenExpCount++;
    }
  });
  if (rewrittenExpCount > 0) {
    changes.push(
      `${rewrittenExpCount} experiência${rewrittenExpCount > 1 ? 's' : ''} reescrita${rewrittenExpCount > 1 ? 's' : ''} com linguagem alinhada ao cargo`,
    );
  }

  const newSoft = rewritten.skills.soft.filter((s) => !original.skills.soft.includes(s));
  if (newSoft.length > 0) {
    changes.push(`${newSoft.length} soft skill${newSoft.length > 1 ? 's' : ''} adicionada${newSoft.length > 1 ? 's' : ''}`);
  }

  if (changes.length === 0) {
    changes.push('Currículo revisado e otimizado para o perfil da vaga');
  }

  return changes;
}

// ── overlay ───────────────────────────────────────────────────────────────────

function Overlay({
  children,
  wide = false,
  isClosing = false,
  onClose,
}: {
  children: React.ReactNode;
  wide?: boolean;
  isClosing?: boolean;
  onClose: () => void;
}) {
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: 'rgba(36,22,75,0.35)',
        animation: isClosing
          ? 'backdropOut 0.32s cubic-bezier(0.4,0,0.2,1) forwards'
          : 'backdropIn 0.2s ease both',
      }}
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose();
      }}
    >
      <style>{`
        @keyframes backdropIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes backdropOut {
          from { opacity: 1; }
          to   { opacity: 0; }
        }
        @keyframes modalIn {
          from { opacity: 0; transform: translateY(12px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes modalOut {
          0%   { opacity: 1; transform: scale(1) translateY(0); }
          40%  { transform: scale(0.97) translateY(2px); }
          100% { opacity: 0; transform: scale(0.93) translateY(6px); }
        }
      `}</style>
      <div
        className={`relative w-full flex flex-col max-h-[90vh] ${wide ? 'max-w-3xl' : 'max-w-md'}`}
        style={{
          background: 'var(--color-surface)',
          borderRadius: '1rem',
          boxShadow: '0 20px 60px rgba(36,22,75,0.18)',
          border: '1px solid var(--color-border)',
          animation: isClosing
            ? 'modalOut 0.32s cubic-bezier(0.4,0,0.2,1) forwards'
            : 'modalIn 0.22s cubic-bezier(0.16,1,0.3,1) both',
        }}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

// ── main component ────────────────────────────────────────────────────────────

export function RewriteResumeFlow({
  matchId,
  originalResume,
  jobTitle,
}: RewriteResumeFlowProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isLimitError, setIsLimitError] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [isClosing, setIsClosing] = useState(false);

  // ── loading stage timer ──
  const stageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearStageTimer = () => {
    if (stageTimerRef.current) {
      clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }
  };

  const scheduleStages = () => {
    let idx = 0;
    const advance = () => {
      idx++;
      if (idx < LOADING_STAGES.length) {
        setLoadingStage(idx);
        stageTimerRef.current = setTimeout(advance, STAGE_DURATIONS[idx]);
      }
    };
    stageTimerRef.current = setTimeout(advance, STAGE_DURATIONS[0]);
  };

  // ── actions ──

  const startRewrite = async () => {
    setPhase('loading');
    setLoadingStage(0);
    setError(null);
    setIsLimitError(false);
    scheduleStages();

    try {
      const result = await rewriteResume(matchId);
      clearStageTimer();
      setLoadingStage(LOADING_STAGES.length - 1);
      await new Promise((r) => setTimeout(r, 400));
      const rewritten = result.improvedData ? { ...result, ...result.improvedData } : result;
      const changes = detectChanges(originalResume, rewritten);
      sessionStorage.setItem('rewrite-summary', JSON.stringify(changes));
      // Marca etapa "Melhoria aplicada" na ProfileCompletionCard
      localStorage.setItem('cvstriker:milestone:improvement_applied', 'true');
      router.push(`/dashboard/historico/${matchId}/cv-builder?tab=improved`);
    } catch (err) {
      clearStageTimer();
      if (err instanceof ApiError && err.reason === 'MONTHLY_RESUME_AI_LIMIT_REACHED') {
        setIsLimitError(true);
        setError('Você atingiu seu limite mensal de melhorias de currículo com IA.');
      } else {
        setError(getSafeErrorMessage(err, 'Não foi possível gerar a reescrita. Tente novamente.'));
      }
      setPhase('error');
    }
  };

const close = useCallback(() => {
    if (phase === 'loading') return; // block close during generation
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      setPhase('idle');
    }, 320);
  }, [phase]);

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <>
      {/* ── Premium CTA card ──────────────────────────────────── */}
      <div
        className="relative overflow-hidden rounded-2xl cursor-pointer group select-none"
        style={{
          background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #4c1d95 100%)',
          boxShadow: '0 4px 24px rgba(79,70,229,0.25)',
        }}
        onClick={() => setPhase('confirm')}
        role="button"
        tabIndex={0}
        aria-label="Reescrever currículo completo para esta vaga"
        onKeyDown={(e) => e.key === 'Enter' && setPhase('confirm')}
      >
        {/* Shimmer on hover */}
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
          style={{
            background:
              'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.07) 50%, transparent 65%)',
          }}
        />

        <div className="relative p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex-1 min-w-0">
              <h3
                className="text-white font-bold text-lg leading-snug mb-2"
                style={{ fontFamily: 'var(--font-family-display)' }}
              >
                Reescrever currículo completo para esta vaga
              </h3>
              <p className="text-purple-200/70 text-sm leading-relaxed">
                A IA reescreve resumo, bullets de experiência e seleção de skills com o vocabulário
                exato da vaga — preservando empresas, cargos e datas.
              </p>
            </div>

            <div
              className="shrink-0 w-full sm:w-48 relative overflow-hidden group/btn inline-flex items-center justify-center whitespace-nowrap px-7 py-3.5 rounded-xl font-semibold tracking-tight text-base text-indigo-900 shadow-sm"
              style={{ background: 'linear-gradient(135deg, #e0e7ff, #c7d2fe)' }}
            >
              <span
                aria-hidden
                className="absolute inset-0 -translate-x-[120%] group-hover/btn:translate-x-[120%] transition-transform duration-500 skew-x-12 pointer-events-none"
                style={{ background: 'rgba(255,255,255,0.25)' }}
              />
              Gerar nova versão
            </div>
          </div>
        </div>
      </div>

      {/* ── Confirm ───────────────────────────────────────────── */}
      {phase === 'confirm' && (
        <Overlay onClose={close} isClosing={isClosing}>
          <div className="p-6 space-y-5 overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--color-accent)' }}>
                  Geração completa
                </p>
                <h2
                  className="text-xl font-bold"
                  style={{ color: 'var(--color-dark)', fontFamily: 'var(--font-family-display)' }}
                >
                  Reescrita completa do currículo
                </h2>
                <p className="text-sm mt-1" style={{ color: 'var(--color-muted)' }}>
                  Vaga:{' '}
                  <span className="font-semibold" style={{ color: 'var(--color-dark)' }}>{jobTitle || 'esta análise'}</span>
                </p>
              </div>
              <button
                onClick={close}
                className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
                style={{ color: 'var(--color-muted)' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-hover)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                aria-label="Fechar"
              >
                <Icon name="X" size={15} strokeWidth={2.2} />
              </button>
            </div>

            {/* O que a IA faz */}
            <div className="bg-surface rounded-xl p-4 space-y-2.5 border border-border">
              <p className="text-[10px] font-bold text-dark/50 uppercase tracking-wider">
                O que será reescrito
              </p>
              {[
                'Resumo profissional — alinhado com o vocabulário e senioridade da vaga',
                'Bullets de experiência — ênfase nas responsabilidades relevantes ao cargo',
                'Seleção e ordem de skills — priorizando o que os filtros ATS buscam',
                'Tom e nível de linguagem — adequado para a área e seniority exigida',
              ].map((item, i) => (
                <div key={i} className="flex gap-2.5 items-start">
                  <span className="text-purple-500 font-bold shrink-0 mt-0.5 text-sm">✦</span>
                  <p className="text-sm text-dark/70 leading-snug">{item}</p>
                </div>
              ))}
            </div>

            {/* Preservação de fatos */}
            <div
              className="rounded-xl p-4"
              style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
            >
              <p
                className="text-xs font-bold uppercase tracking-wider mb-1"
                style={{ color: 'var(--color-dark)' }}
              >
                Fatos do histórico preservados
              </p>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--color-muted)' }}>
                Empresas, cargos, datas, certificações e projetos{' '}
                <strong style={{ color: 'var(--color-dark)' }}>não são inventados nem alterados</strong>. Apenas o texto descritivo é
                adaptado para a vaga.
              </p>
            </div>

            {/* Crédito */}
            <div
              className="flex items-center gap-3 rounded-xl px-4 py-3"
              style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
            >
              <svg
                className="shrink-0"
                style={{ color: 'var(--color-accent)' }}
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                Esta ação usa <strong style={{ color: 'var(--color-dark)' }}>1 melhoria mensal com IA</strong>.
                Sua cota é renovada automaticamente todos os meses.
              </p>
            </div>


            <div className="flex gap-3 pt-1">
              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                onClick={startRewrite}
                style={
                  {
                    background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                    boxShadow: '0 2px 14px rgba(79,70,229,0.35)',
                  } as React.CSSProperties
                }
              >
                <span className="inline-flex items-center gap-2">
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                  </svg>
                  Gerar nova versão
                </span>
              </Button>
              <button
                onClick={close}
                className="px-5 py-3 text-sm font-semibold text-muted hover:text-dark transition-colors rounded-xl border border-border hover:border-accent/30"
              >
                Cancelar
              </button>
            </div>
          </div>
        </Overlay>
      )}

      {/* ── Loading ───────────────────────────────────────────── */}
      {phase === 'loading' && (
        <Overlay onClose={() => {}} isClosing={isClosing}>
          <div className="p-8 text-center space-y-7">
            {/* Animated icon */}
            <div className="flex justify-center">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
              >
                <svg
                  className="animate-spin"
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              </div>
            </div>

            <div>
              <h3
                className="font-bold text-dark text-lg mb-1"
                style={{ fontFamily: 'var(--font-family-display)' }}
              >
                Gerando nova versão...
              </h3>
              <p className="text-sm text-muted">Isso pode levar alguns segundos</p>
            </div>

            {/* Stage list */}
            <div className="space-y-3 text-left max-w-xs mx-auto">
              {LOADING_STAGES.map((stage, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-3 transition-all duration-400 ${
                    i <= loadingStage ? 'opacity-100' : 'opacity-20'
                  }`}
                >
                  <div
                    className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black transition-all duration-300 ${
                      i < loadingStage
                        ? 'bg-green-500 text-white'
                        : i === loadingStage
                        ? 'bg-purple-500 text-white animate-pulse'
                        : 'bg-border text-muted'
                    }`}
                  >
                    {i < loadingStage ? '✓' : i + 1}
                  </div>
                  <span
                    className={`text-sm transition-colors ${
                      i === loadingStage
                        ? 'text-dark font-semibold'
                        : i < loadingStage
                        ? 'text-dark/40 line-through'
                        : 'text-muted'
                    }`}
                  >
                    {stage}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Overlay>
      )}


      {/* ── Error ─────────────────────────────────────────────── */}
      {phase === 'error' && (
        <Overlay onClose={close} isClosing={isClosing}>
          <div className="p-6 space-y-5 overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--color-danger, #d94b63)' }}>
                  Erro na geração
                </p>
                <h2
                  className="text-xl font-bold"
                  style={{ color: 'var(--color-dark)', fontFamily: 'var(--font-family-display)' }}
                >
                  Não foi possível gerar a reescrita
                </h2>
              </div>
              <button
                onClick={close}
                className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
                style={{ color: 'var(--color-muted)' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-hover)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                aria-label="Fechar"
              >
                <Icon name="X" size={15} strokeWidth={2.2} />
              </button>
            </div>

            <div
              className={`rounded-xl p-4 border ${
                isLimitError
                  ? 'bg-amber-50 border-amber-200'
                  : 'bg-red-50 border-red-200'
              }`}
            >
              <p
                className={`text-sm font-semibold leading-relaxed ${
                  isLimitError ? 'text-amber-800' : 'text-red-700'
                }`}
              >
                {isLimitError ? (
                  <>
                    <svg
                      className="inline mr-1.5 mb-0.5"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                    {error}
                  </>
                ) : (
                  <>⚠ {error}</>
                )}
              </p>
            </div>

            <div className="flex gap-3">
              {isLimitError ? (
                <Link
                  href="/dashboard/subscription"
                  className="flex-1 text-center px-5 py-3 rounded-xl font-bold text-sm text-white"
                  style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)' }}
                >
                  Ver uso e plano
                </Link>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  className="flex-1"
                  onClick={() => setPhase('confirm')}
                >
                  Tentar novamente
                </Button>
              )}
              <button
                onClick={close}
                className="px-5 py-3 text-sm font-semibold text-muted hover:text-dark rounded-xl border border-border"
              >
                Fechar
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </>
  );
}
