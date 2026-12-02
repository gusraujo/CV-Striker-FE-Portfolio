'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ApiError, translateResume } from '@/lib/api';
import { getSafeErrorMessage } from '@/lib/error-messages';
import { requestFeedbackPulse } from '@/lib/feedback-pulse';
import { ResumeLanguage, RESUME_LANGUAGE_LABELS, ResumeVariant } from '@/lib/types';
import { Button } from '@/components/shared/Button';
import { Icon } from '@/components/shared/Icon';

type Phase = 'idle' | 'confirm' | 'loading' | 'error';

interface TranslateResumeFlowProps {
  matchId: string;
  /** Se fornecido, chama o callback em vez de redirecionar para o CV Builder. */
  onComplete?: (lang: 'EN' | 'ES', variant: ResumeVariant) => void;
  /** Renderiza apenas um botão compacto em vez do card completo. */
  compact?: boolean;
  /** Idioma já traduzido — muda o label para "Retraduzir". */
  existingLang?: 'EN' | 'ES' | null;
}

const TARGET_LANGUAGES = (['EN', 'ES'] as const) satisfies readonly Exclude<ResumeLanguage, 'PT_BR'>[];

const LOADING_STAGES = [
  'Lendo estrutura e conteúdo do currículo',
  'Traduzindo terminologia técnica e soft skills',
  'Adaptando resumo profissional ao idioma alvo',
  'Revisando consistência e formatação',
] as const;

const STAGE_DURATIONS = [2000, 3000, 3500, 1500];

function Overlay({
  children,
  isClosing = false,
  onClose,
}: {
  children: React.ReactNode;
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
        @keyframes backdropIn  { from { opacity: 0; } to { opacity: 1; } }
        @keyframes backdropOut { from { opacity: 1; } to { opacity: 0; } }
        @keyframes modalIn  { from { opacity: 0; transform: translateY(12px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes modalOut { 0% { opacity: 1; transform: scale(1) translateY(0); } 40% { transform: scale(0.97) translateY(2px); } 100% { opacity: 0; transform: scale(0.93) translateY(6px); } }
      `}</style>
      <div
        className="relative w-full flex flex-col max-h-[90vh] max-w-md"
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

export function TranslateResumeFlow({ matchId, onComplete, compact, existingLang }: TranslateResumeFlowProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('idle');
  const [selectedLang, setSelectedLang] = useState<'EN' | 'ES'>('EN');
  const [error, setError] = useState<string | null>(null);
  const [isPlanError, setIsPlanError] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [isClosing, setIsClosing] = useState(false);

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

  const startTranslation = async () => {
    setPhase('loading');
    setLoadingStage(0);
    setError(null);
    setIsPlanError(false);
    scheduleStages();

    try {
      const variant = await translateResume(matchId, selectedLang);
      clearStageTimer();
      setLoadingStage(LOADING_STAGES.length - 1);
      await new Promise((r) => setTimeout(r, 400));
      requestFeedbackPulse('translation', {
        match_id: matchId,
        target_language: selectedLang,
      });
      if (onComplete) {
        onComplete(selectedLang, variant);
        setPhase('idle');
      } else {
        router.push(`/dashboard/historico/${matchId}/cv-builder?tab=translated&lang=${selectedLang}`);
      }
    } catch (err) {
      clearStageTimer();
      if (err instanceof ApiError && err.reason === 'PRO_REQUIRED') {
        setIsPlanError(true);
        setError('A tradução para outros idiomas é exclusiva do plano Pro.');
      } else {
        setError(getSafeErrorMessage(err, 'Não foi possível traduzir o currículo. Tente novamente.'));
      }
      setPhase('error');
    }
  };

  const close = useCallback(() => {
    if (phase === 'loading') return;
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      setPhase('idle');
    }, 320);
  }, [phase]);

  // ── Conteúdo dos modais (compartilhado entre modos) ─────────────────────────

  const confirmModal = (
    <div className="p-6 space-y-5 overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: '#0ea5e9' }}>
            Tradução de currículo
          </p>
          <h2
            className="text-xl font-bold"
            style={{ color: 'var(--color-dark)', fontFamily: 'var(--font-family-display)' }}
          >
            Escolha o idioma de destino
          </h2>
        </div>
        <button
          onClick={close}
          className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
          style={{ color: 'var(--color-muted)' }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--color-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          aria-label="Fechar"
        >
          <Icon name="X" size={15} strokeWidth={2.2} />
        </button>
      </div>

      {/* Seletor de idioma */}
      <div className="grid grid-cols-2 gap-3">
        {TARGET_LANGUAGES.map((lang) => (
          <button
            key={lang}
            onClick={() => setSelectedLang(lang)}
            className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-150 font-semibold text-sm"
            style={{
              borderColor: selectedLang === lang ? '#0ea5e9' : 'var(--color-border)',
              background: selectedLang === lang ? 'rgba(14,165,233,0.07)' : 'var(--color-surface)',
              color: selectedLang === lang ? '#0369a1' : 'var(--color-muted)',
            }}
          >
            <span className="text-2xl">{lang === 'EN' ? '🇺🇸' : '🇪🇸'}</span>
            {RESUME_LANGUAGE_LABELS[lang]}
          </button>
        ))}
      </div>

      {/* O que é preservado */}
      <div className="bg-surface rounded-xl p-4 space-y-2.5 border border-border">
        <p className="text-[10px] font-bold text-dark/50 uppercase tracking-wider">
          O que a tradução preserva
        </p>
        {[
          'Empresas, cargos, datas e certificações — sem invenções',
          'Terminologia técnica adaptada para o idioma alvo',
          'Estrutura e formatação idênticas ao original',
        ].map((item, i) => (
          <div key={i} className="flex gap-2.5 items-start">
            <span className="text-sky-500 font-bold shrink-0 mt-0.5 text-sm">✦</span>
            <p className="text-sm text-dark/70 leading-snug">{item}</p>
          </div>
        ))}
      </div>

      {/* Regra do plano */}
      <div
        className="flex items-center gap-3 rounded-xl px-4 py-3"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <svg
          className="shrink-0"
          style={{ color: '#0ea5e9' }}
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
          Traduções para inglês e espanhol estão{' '}
          <strong style={{ color: 'var(--color-dark)' }}>incluídas no plano Pro</strong> e não consomem suas melhorias mensais.
        </p>
      </div>

      <div className="flex gap-3 pt-1">
        <Button
          variant="primary"
          size="lg"
          className="flex-1"
          onClick={startTranslation}
          style={
            {
              background: 'linear-gradient(135deg, #0369a1, #0284c7)',
              boxShadow: '0 2px 14px rgba(3,105,161,0.35)',
            } as React.CSSProperties
          }
        >
          <span className="inline-flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            Traduzir para {RESUME_LANGUAGE_LABELS[selectedLang]}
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
  );

  const loadingModal = (
    <div className="p-8 text-center space-y-7">
      <div className="flex justify-center">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #0369a1, #0284c7)' }}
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
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
        </div>
      </div>

      <div>
        <h3
          className="font-bold text-dark text-lg mb-1"
          style={{ fontFamily: 'var(--font-family-display)' }}
        >
          Traduzindo para {RESUME_LANGUAGE_LABELS[selectedLang]}...
        </h3>
        <p className="text-sm text-muted">Isso pode levar alguns segundos</p>
      </div>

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
                  ? 'bg-sky-500 text-white animate-pulse'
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
  );

  const errorModal = (
    <div className="p-6 space-y-5 overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--color-danger, #d94b63)' }}>
            Erro na tradução
          </p>
          <h2
            className="text-xl font-bold"
            style={{ color: 'var(--color-dark)', fontFamily: 'var(--font-family-display)' }}
          >
            Não foi possível traduzir o currículo
          </h2>
        </div>
        <button
          onClick={close}
          className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
          style={{ color: 'var(--color-muted)' }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--color-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          aria-label="Fechar"
        >
          <Icon name="X" size={15} strokeWidth={2.2} />
        </button>
      </div>

      <div
        className={`rounded-xl p-4 border ${
          isPlanError ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200'
        }`}
      >
        <p className={`text-sm font-semibold leading-relaxed ${isPlanError ? 'text-amber-800' : 'text-red-700'}`}>
          {isPlanError ? (
            <>
              <svg className="inline mr-1.5 mb-0.5" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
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
        {isPlanError ? (
          <Link
            href="/dashboard/subscription"
            className="flex-1 text-center px-5 py-3 rounded-xl font-bold text-sm text-white"
            style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)' }}
          >
            Conhecer o plano Pro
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
  );

  // ── Modo compacto ────────────────────────────────────────────────────────────

  if (compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setPhase('confirm')}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-border hover:border-sky-500/40 transition-all group"
          style={{ background: 'var(--color-surface-muted)' }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(14,165,233,0.06)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--color-surface-muted)')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
            strokeLinecap="round" strokeLinejoin="round" style={{ color: '#0ea5e9', flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span className="text-xs font-semibold text-dark/70 group-hover:text-sky-700 transition-colors flex-1 text-left">
            {existingLang
              ? `Retraduzir (${RESUME_LANGUAGE_LABELS[existingLang]})`
              : 'Traduzir para outro idioma'}
          </span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
            strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--color-muted)', flexShrink: 0 }}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        {phase === 'confirm' && <Overlay onClose={close} isClosing={isClosing}>{confirmModal}</Overlay>}
        {phase === 'loading' && <Overlay onClose={() => {}} isClosing={isClosing}>{loadingModal}</Overlay>}
        {phase === 'error'   && <Overlay onClose={close} isClosing={isClosing}>{errorModal}</Overlay>}
      </>
    );
  }

  // ── Modo card completo (padrão) ──────────────────────────────────────────────

  return (
    <>
      {/* ── CTA card ─────────────────────────────────────────── */}
      <div
        className="relative overflow-hidden rounded-2xl cursor-pointer group select-none"
        style={{
          background: 'linear-gradient(135deg, #0c4a6e 0%, #075985 55%, #0369a1 100%)',
          boxShadow: '0 4px 24px rgba(3,105,161,0.25)',
        }}
        onClick={() => setPhase('confirm')}
        role="button"
        tabIndex={0}
        aria-label="Traduzir currículo para outro idioma"
        onKeyDown={(e) => e.key === 'Enter' && setPhase('confirm')}
      >
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
          style={{ background: 'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.07) 50%, transparent 65%)' }}
        />
        <div className="relative p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex-1 min-w-0">
              <h3
                className="text-white font-bold text-lg leading-snug mb-2"
                style={{ fontFamily: 'var(--font-family-display)' }}
              >
                Traduzir currículo para outro idioma
              </h3>
              <p className="text-sky-200/70 text-sm leading-relaxed">
                Gere uma versão em inglês ou espanhol preservando estrutura, empresas e datas — pronta para vagas internacionais.
              </p>
            </div>
            <div
              className="shrink-0 w-full sm:w-48 relative overflow-hidden group/btn inline-flex items-center justify-center whitespace-nowrap px-7 py-3.5 rounded-xl font-semibold tracking-tight text-base text-sky-900 shadow-sm"
              style={{ background: 'linear-gradient(135deg, #bae6fd, #7dd3fc)' }}
            >
              <span
                aria-hidden
                className="absolute inset-0 -translate-x-[120%] group-hover/btn:translate-x-[120%] transition-transform duration-500 skew-x-12 pointer-events-none"
                style={{ background: 'rgba(255,255,255,0.25)' }}
              />
              Traduzir CV
            </div>
          </div>
        </div>
      </div>

      {phase === 'confirm' && <Overlay onClose={close} isClosing={isClosing}>{confirmModal}</Overlay>}
      {phase === 'loading' && <Overlay onClose={() => {}} isClosing={isClosing}>{loadingModal}</Overlay>}
      {phase === 'error'   && <Overlay onClose={close} isClosing={isClosing}>{errorModal}</Overlay>}
    </>
  );
}
