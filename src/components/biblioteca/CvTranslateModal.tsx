'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/shared/Icon';
import { Button } from '@/components/shared/Button';
import { translateCvProfile } from '@/lib/api';
import { track } from '@/lib/analytics';
import { CvProfile } from '@/lib/types';

type Phase = 'form' | 'loading' | 'done';

interface CvTranslateModalProps {
  isOpen: boolean;
  cvBase: CvProfile | null;
  isPro: boolean;
  onTranslated: (profile: CvProfile) => void;
  onClose: () => void;
}

const TARGET_LANGUAGES = [
  { value: 'EN' as const, label: 'Inglês', flag: '🇺🇸' },
  { value: 'ES' as const, label: 'Espanhol', flag: '🇪🇸' },
];

const LOADING_STAGES = [
  'Lendo estrutura e conteúdo do currículo',
  'Traduzindo terminologia técnica e soft skills',
  'Adaptando o resumo profissional',
  'Revisando consistência e formatação',
];

const STAGE_INTERVAL_MS = 3500;

export function CvTranslateModal({ isOpen, cvBase, onTranslated, onClose }: CvTranslateModalProps) {
  const [phase, setPhase] = useState<Phase>('form');
  const [targetLang, setTargetLang] = useState<'EN' | 'ES'>('EN');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [stageIdx, setStageIdx] = useState(0);
  const backdropRef = useRef<HTMLDivElement>(null);
  const stageIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Pré-preenche nome ao abrir ou ao trocar idioma
  useEffect(() => {
    if (cvBase) {
      setName(`${cvBase.name} — ${targetLang === 'EN' ? 'EN' : 'ES'}`);
    }
  }, [cvBase, targetLang, isOpen]);

  // Reset ao fechar
  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        setPhase('form');
        setError(null);
        setStageIdx(0);
      }, 250);
      return;
    }
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape' && phase === 'form') onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [isOpen, phase, onClose]);

  function startStageRotation() {
    setStageIdx(0);
    stageIntervalRef.current = setInterval(() => {
      setStageIdx((i) => Math.min(i + 1, LOADING_STAGES.length - 1));
    }, STAGE_INTERVAL_MS);
  }

  function stopStageRotation() {
    if (stageIntervalRef.current) {
      clearInterval(stageIntervalRef.current);
      stageIntervalRef.current = null;
    }
  }

  async function handleSubmit() {
    if (!cvBase || !name.trim()) return;
    setError(null);
    setPhase('loading');
    startStageRotation();
    track('cv_translation_started', { base_profile_id: cvBase.id, target_lang: targetLang });

    try {
      const profile = await translateCvProfile(cvBase.id, { name: name.trim(), targetLang });
      stopStageRotation();
      track('cv_translation_completed', { base_profile_id: cvBase.id, new_profile_id: profile.id, target_lang: targetLang });
      setPhase('done');
      setTimeout(() => {
        onTranslated(profile);
      }, 800);
    } catch (err) {
      stopStageRotation();
      const msg = err instanceof Error ? err.message : 'Não foi possível criar a variação traduzida.';
      track('cv_translation_failed', { base_profile_id: cvBase.id, target_lang: targetLang, error: msg });
      setError(msg);
      setPhase('form');
    }
  }

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(36,22,75,0.38)', backdropFilter: 'blur(4px)', animation: 'backdropIn 0.2s ease both' }}
      onClick={(e) => { if (e.target === backdropRef.current && phase === 'form') onClose(); }}
    >
      <style>{`
        @keyframes backdropIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes modalIn { from { opacity: 0; transform: translateY(12px) scale(0.98) } to { opacity: 1; transform: translateY(0) scale(1) } }
      `}</style>

      <div
        className="relative w-full bg-surface rounded-2xl shadow-2xl border border-border overflow-hidden"
        style={{ maxWidth: 440, animation: 'modalIn 0.22s cubic-bezier(0.16,1,0.3,1) both' }}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-border flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-accent">Biblioteca de Currículos</p>
            <h2 className="font-bold text-dark mt-0.5" style={{ fontFamily: 'var(--font-family-display)' }}>
              Traduzir para outro idioma
            </h2>
          </div>
          {phase === 'form' && (
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-dark hover:bg-surface-muted transition-colors"
            >
              <Icon name="X" size={16} strokeWidth={2.2} />
            </button>
          )}
        </div>

        <div className="p-6">

          {/* ── Form ── */}
          {phase === 'form' && (
            <div className="space-y-5 animate-fade-up">
              {/* Info do Base */}
              {cvBase && (
                <div className="flex items-center gap-3 rounded-xl bg-surface-muted px-4 py-3">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm text-white shrink-0"
                    style={{ background: 'var(--gradient-cta)' }}
                  >
                    {cvBase.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-dark truncate">{cvBase.name}</p>
                    <p className="text-xs text-muted">Currículo Base · {cvBase.lang === 'PT_BR' ? 'Português' : cvBase.lang}</p>
                  </div>
                  <Icon name="ArrowRight" size={14} strokeWidth={2} className="text-muted shrink-0" />
                </div>
              )}

              {/* Idioma alvo */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-dark/60 uppercase tracking-wider">Idioma alvo</label>
                <div className="flex gap-2">
                  {TARGET_LANGUAGES.map((lang) => (
                    <button
                      key={lang.value}
                      type="button"
                      onClick={() => setTargetLang(lang.value)}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                        targetLang === lang.value
                          ? 'border-accent bg-accent/6 text-accent'
                          : 'border-border bg-surface text-dark hover:border-accent/40'
                      }`}
                    >
                      <span>{lang.flag}</span>
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Nome da variação */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-dark/60 uppercase tracking-wider">Nome da variação</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={`Ex.: ${cvBase?.name ?? 'Currículo'} — EN`}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-dark placeholder-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl bg-danger/6 border border-danger/20 px-4 py-3">
                  <Icon name="AlertCircle" size={15} strokeWidth={2} className="text-danger shrink-0 mt-0.5" />
                  <p className="text-sm text-danger">{error}</p>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <Button variant="secondary" size="md" className="flex-1" onClick={onClose}>
                  Cancelar
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  className="flex-1 flex items-center justify-center gap-2"
                  onClick={handleSubmit}
                  disabled={!name.trim() || !cvBase}
                >
                  <Icon name="Globe" size={14} strokeWidth={2.5} />
                  Traduzir currículo
                </Button>
              </div>
            </div>
          )}

          {/* ── Loading ── */}
          {phase === 'loading' && (
            <div className="flex flex-col items-center gap-6 py-8 animate-fade-up">
              <div
                className="w-12 h-12 rounded-full border-2 animate-spin"
                style={{ borderColor: 'rgba(107,79,255,0.15)', borderTopColor: 'var(--color-accent)' }}
              />
              <div className="text-center space-y-1">
                <p className="font-semibold text-dark text-sm">Traduzindo com IA...</p>
                <p className="text-xs text-muted transition-all duration-500">
                  {LOADING_STAGES[stageIdx]}
                </p>
              </div>
              <div className="flex gap-1">
                {LOADING_STAGES.map((_, i) => (
                  <div
                    key={i}
                    className="h-1 rounded-full transition-all duration-500"
                    style={{
                      width: i === stageIdx ? 20 : 6,
                      background: i <= stageIdx ? 'var(--color-accent)' : 'var(--color-border)',
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── Done ── */}
          {phase === 'done' && (
            <div className="flex flex-col items-center gap-4 py-8 animate-fade-up">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: 'var(--color-success)/12' }}>
                <Icon name="CheckCircle2" size={30} strokeWidth={1.5} className="text-success" />
              </div>
              <div className="text-center">
                <p className="font-bold text-dark">Variação criada com sucesso!</p>
                <p className="text-xs text-muted mt-1">Abrindo o editor...</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
