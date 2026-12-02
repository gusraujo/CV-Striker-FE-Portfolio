'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/shared/Card';
import { Icon } from '@/components/shared/Icon';
import { Button } from '@/components/shared/Button';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { UpgradeModal } from '@/components/shared/UpgradeModal';
import { CvRankingModal } from '@/components/biblioteca/CvRankingModal';
import { useMatch } from '@/hooks/useAnalysis';
import { getMyResumes, getCvProfiles } from '@/lib/api';
import { requestFeedbackPulse } from '@/lib/feedback-pulse';
import { track } from '@/lib/analytics';
import { MatchRecordResponse, ResumeListItem, CvProfileListItem } from '@/lib/types';
import { saveJobSearchContext } from '@/lib/job-search';

const AI_STAGES = [
  { label: 'Conectando ao serviço de IA...', icon: 'RefreshCw' as const },
  { label: 'Extraindo requisitos da vaga...', icon: 'FileText' as const },
  { label: 'Lendo seu perfil profissional...', icon: 'User' as const },
  { label: 'Analisando compatibilidade...', icon: 'Zap' as const },
  { label: 'Calculando score ATS...', icon: 'BarChart2' as const },
  { label: 'Identificando palavras-chave...', icon: 'Tag' as const },
  { label: 'Gerando sugestões personalizadas...', icon: 'Sparkles' as const },
  { label: 'Compilando resultado final...', icon: 'CheckCircle2' as const },
];

const STAGE_DELAYS = [0, 900, 2500, 4200, 6400, 8600, 10800, 13200];

const ROW_H = 54;
function rememberResumeForJobSearch(resumeId: string) {
  if (typeof window === 'undefined' || !resumeId) return;
  saveJobSearchContext({ resumeId, targetTitle: null, createdAt: Date.now() });
}

function AiLoadingPanel({ stageIdx }: { stageIdx: number }) {
  const translateY = (1 - stageIdx) * ROW_H;

  return (
    <div className="flex flex-col items-center gap-6 py-6 w-full">
      <div className="text-center">
        <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
          Analisando compatibilidade
        </p>
        <p className="text-xs text-muted mt-0.5">Isso pode levar alguns segundos...</p>
      </div>

      <div className="relative mx-auto" style={{ width: 280, height: ROW_H * 3, clipPath: 'inset(0 -999px)' }}>
        {/* Fade top */}
        <div
          className="absolute inset-x-0 top-0 z-10 pointer-events-none"
          style={{ height: ROW_H * 0.85, background: 'linear-gradient(to bottom, var(--color-surface) 0%, transparent 100%)' }}
        />
        {/* Fade bottom */}
        <div
          className="absolute inset-x-0 bottom-0 z-10 pointer-events-none"
          style={{ height: ROW_H * 0.85, background: 'linear-gradient(to top, var(--color-surface) 0%, transparent 100%)' }}
        />
        <div style={{ transform: `translateY(${translateY}px)`, transition: 'transform 0.55s cubic-bezier(0.4, 0, 0.2, 1)' }}>
          {AI_STAGES.map((s, i) => {
            const dist = i - stageIdx;
            const isActive = dist === 0;
            const isAdjacent = Math.abs(dist) === 1;
            const scale = isActive ? 1.08 : isAdjacent ? 0.94 : 0.88;
            const opacity = isActive ? 1 : isAdjacent ? 0.35 : 0.1;
            return (
              <div
                key={i}
                className="flex items-center gap-3"
                style={{
                  height: ROW_H,
                  transform: `scale(${scale})`,
                  transformOrigin: 'center left',
                  opacity,
                  transition: 'transform 0.55s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.55s ease',
                }}
              >
                <div className="w-5 h-5 shrink-0 relative flex items-center justify-center">
                  {isActive ? (
                    /* Spinning ring for active step */
                    <>
                      <div
                        className="absolute inset-0 rounded-full border-2 animate-spin"
                        style={{ borderColor: 'rgba(107,79,255,0.15)', borderTopColor: 'var(--color-accent)' }}
                      />
                      <Icon name={s.icon} size={9} style={{ color: 'var(--color-accent)' }} />
                    </>
                  ) : i < stageIdx ? (
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center"
                      style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.4)' }}
                    >
                      <Icon name="Check" size={9} strokeWidth={3} style={{ color: '#34d399' }} />
                    </div>
                  ) : (
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center"
                      style={{ background: 'var(--color-border)', border: '1px solid var(--color-border)' }}
                    >
                      <Icon name={s.icon} size={9} className="text-muted" />
                    </div>
                  )}
                </div>
                <span style={{
                  color: isActive ? 'var(--color-dark)' : i < stageIdx ? 'var(--color-success)' : 'var(--color-muted)',
                  fontFamily: 'var(--font-family-sans)',
                  fontWeight: isActive ? 600 : 500,
                  fontSize: '0.9375rem',
                  transition: 'color 0.55s ease',
                  whiteSpace: 'nowrap',
                }}>
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CacheHitPanel({ result, onView }: { result: MatchRecordResponse; onView: () => void }) {
  const date = result.analyzedAt
    ? new Date(result.analyzedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="flex flex-col items-center gap-5 py-4 w-full animate-fade-up">
      <div className="w-14 h-14 rounded-2xl bg-warning/15 flex items-center justify-center text-3xl">
        ⚡
      </div>
      <div className="text-center space-y-1">
        <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
          Resultado em cache
        </p>
        <p className="text-sm text-muted" suppressHydrationWarning>
          Esta vaga já foi analisada{date ? ` em ${date}` : ''}. Nenhuma análise do limite mensal foi consumida.
        </p>
      </div>
      <div className="w-full flex flex-col gap-2">
        <button
          type="button"
          onClick={onView}
          className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm text-white transition-colors"
          style={{ background: 'var(--color-accent)' }}
        >
          Ver resultado anterior
        </button>
      </div>
    </div>
  );
}


export default function AnalisarPage() {
  const router = useRouter();
  const [jobDescription, setJobDescription] = useState('');
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeDismissed, setUpgradeDismissed] = useState(false);
  const stageTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const [cachedResult, setCachedResult] = useState<MatchRecordResponse | null>(null);

  // CvProfile state
  const [cvProfiles, setCvProfiles] = useState<CvProfileListItem[]>([]);
  const [cvProfilesLoaded, setCvProfilesLoaded] = useState(false);
  const [cvProfilesFailed, setCvProfilesFailed] = useState(false);
  const [selectedCvProfileId, setSelectedCvProfileId] = useState<string | null>(null);
  const [rankingModalOpen, setRankingModalOpen] = useState(false);
  const [pendingAnalysis, setPendingAnalysis] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = window.localStorage.getItem('cvstriker:import-job-desc');
    if (!raw) return;
    window.localStorage.removeItem('cvstriker:import-job-desc');
    try {
      const { text, ts } = JSON.parse(raw) as { text: string; ts: number };
      if (Date.now() - ts < 15000) setJobDescription(text);
    } catch {}
  }, []);

  const { loading, error, limitReached, analysisInProgress, analyze } = useMatch();

  const isUpgradeOpen = showUpgrade || (!!limitReached && !upgradeDismissed);

  const [resumeOpen, setResumeOpen] = useState(false);
  const resumeDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!resumeOpen) return;
    const handler = (e: MouseEvent) => {
      if (resumeDropdownRef.current && !resumeDropdownRef.current.contains(e.target as Node)) {
        setResumeOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [resumeOpen]);

  // Load CvProfiles first; fall back to Resumes on failure
  useEffect(() => {
    getCvProfiles()
      .then((data) => {
        const activeProfiles = data.filter((profile) => profile.status !== 'ARCHIVED');
        setCvProfiles(activeProfiles);
        const base = activeProfiles.find((p) => p.profileType === 'BASE');
        if (base) setSelectedCvProfileId(base.id);
        setCvProfilesLoaded(true);
      })
      .catch(() => {
        setCvProfilesFailed(true);
        setCvProfilesLoaded(true);
        getMyResumes().then((data) => {
          setResumes(data);
          if (data.length > 0) setSelectedResumeId(data[0].id);
        }).catch(() => {});
      });
  }, []);

  const runAnalysis = useCallback(async (cvProfileId: string | null, resumeId: string) => {
    stageTimers.current.forEach(clearTimeout);
    stageTimers.current = [];
    setCurrentStep(0);

    STAGE_DELAYS.forEach((delay, i) => {
      const t = setTimeout(() => setCurrentStep(i), delay);
      stageTimers.current.push(t);
    });

    const result = await analyze(resumeId, jobDescription, null, cvProfileId);

    stageTimers.current.forEach(clearTimeout);
    stageTimers.current = [];
    setCurrentStep(AI_STAGES.length - 1);

    window.dispatchEvent(new CustomEvent('plan:refresh'));

    if (result?.matchId) {
      rememberResumeForJobSearch(cvProfileId ?? resumeId);
      if (result.cached) {
        setCachedResult(result);
        return;
      }
      requestFeedbackPulse('resume_analysis', { resume_id: cvProfileId ?? resumeId, match_id: result.matchId });
      await new Promise((r) => setTimeout(r, 500));
      router.push(`/dashboard/historico/${result.matchId}`);
    }
  }, [analyze, jobDescription, router]);

  const handleAnalyze = async () => {
    setUpgradeDismissed(false);
    setCachedResult(null);
    // CvProfile flow
    if (!cvProfilesFailed && cvProfilesLoaded) {
      const base = cvProfiles.find((p) => p.profileType === 'BASE');
      const variants = cvProfiles.filter((p) => p.profileType === 'VARIANT');

      if (!base) {
        // No base — handled in UI with CTA
        return;
      }

      if (variants.length === 0) {
        // Only base — use it directly
        await runAnalysis(base.id, base.id);
        return;
      }

      // Has variants — open ranking modal
      setPendingAnalysis(true);
      setRankingModalOpen(true);
      return;
    }

    // Fallback: legacy Resume flow
    await runAnalysis(null, selectedResumeId);
  };

  const handleCvProfileSelected = useCallback(async (profile: CvProfileListItem) => {
    setSelectedCvProfileId(profile.id);
    setRankingModalOpen(false);
    if (profile.derivationType === 'TRANSLATED') {
      track('translated_cv_used_in_analysis', { cv_profile_id: profile.id, lang: profile.lang });
    }
    if (pendingAnalysis) {
      setPendingAnalysis(false);
      await runAnalysis(profile.id, profile.id);
    }
  }, [runAnalysis, pendingAnalysis]);

  const handleViewCached = useCallback(() => {
    if (cachedResult?.matchId) {
      router.push(`/dashboard/historico/${cachedResult.matchId}`);
    }
  }, [cachedResult, router]);

  // Helpers para renderização do seletor
  const useCvProfiles = cvProfilesLoaded && !cvProfilesFailed;
  const cvBase = cvProfiles.find((p) => p.profileType === 'BASE') ?? null;
  const cvVariants = cvProfiles.filter((p) => p.profileType === 'VARIANT');
  const selectedCvProfile = cvProfiles.find((p) => p.id === selectedCvProfileId) ?? null;
  const canAnalyze = useCvProfiles
    ? !!cvBase
    : !!selectedResumeId;

  return (
    <div className="space-y-8">
      <UpgradeModal
        isOpen={isUpgradeOpen}
        onClose={() => { setShowUpgrade(false); setUpgradeDismissed(true); }}
        variant="analysis"
      />

      {useCvProfiles && (
        <CvRankingModal
          isOpen={rankingModalOpen}
          jobDescription={pendingAnalysis ? jobDescription : ''}
          profiles={cvProfiles}
          onSelect={(cvProfileId) => {
            const profile = cvProfiles.find((item) => item.id === cvProfileId);
            if (profile) void handleCvProfileSelected(profile);
          }}
          onSkip={() => {
            const fallback = selectedCvProfile ?? cvBase ?? cvProfiles[0];
            if (fallback) void handleCvProfileSelected(fallback);
          }}
          onClose={() => { setRankingModalOpen(false); setPendingAnalysis(false); }}
        />
      )}

      <PageHeader
        title="Analisar Vaga"
        subtitle="Cole a descrição da vaga e veja seu score de compatibilidade."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
        <ScrollReveal delay={100} className="h-full">
          <Card hoverable={false} className="h-full">
            <div className="space-y-5">
              {/* CvProfile selector */}
              {useCvProfiles && cvBase && (
                <div>
                  <label className="block font-bold text-dark mb-2">Currículo a usar</label>
                  {cvVariants.length === 0 ? (
                    // Only base — show it as a fixed display
                    <div className="flex items-center gap-3 bg-surface-muted rounded-xl px-4 py-3">
                      <span className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-sm shrink-0" style={{ background: 'var(--color-accent)' }}>
                        {cvBase.name?.charAt(0)?.toUpperCase() ?? '?'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-dark text-sm truncate">{cvBase.name}</p>
                        <p className="text-xs text-muted">Currículo Base</p>
                      </div>
                      <Link href="/dashboard/biblioteca" className="shrink-0 text-xs font-medium text-accent hover:underline">
                        Gerenciar →
                      </Link>
                    </div>
                  ) : (
                    // Has variants — show selected profile + button to change via ranking modal
                    <div className="flex items-center gap-3 border border-border rounded-xl px-4 py-3 bg-surface">
                      <span className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-sm shrink-0" style={{ background: 'var(--color-accent)' }}>
                        {(selectedCvProfile ?? cvBase).name?.charAt(0)?.toUpperCase() ?? '?'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-dark text-sm truncate">{selectedCvProfile?.name ?? cvBase.name}</p>
                        {selectedCvProfile?.targetRole && <p className="text-xs text-muted truncate">{selectedCvProfile.targetRole}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => { setPendingAnalysis(false); setRankingModalOpen(true); }}
                        className="shrink-0 text-xs font-bold text-accent hover:underline"
                      >
                        Trocar
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* No CvProfile Base yet */}
              {useCvProfiles && !cvBase && (
                <div className="bg-warning/10 border border-warning/20 rounded-xl px-4 py-3 text-sm text-dark">
                  Você ainda não criou um Currículo Base.{' '}
                  <Link href="/dashboard/biblioteca" className="font-bold text-accent underline">
                    Criar agora →
                  </Link>
                </div>
              )}

              {/* Legacy Resume selector (fallback) */}
              {!useCvProfiles && resumes.length > 0 && (
                <div>
                  <label className="block font-bold text-dark mb-2">Currículo a usar</label>
                  {resumes.length === 1 ? (
                    <div className="flex items-center gap-3 bg-surface-muted rounded-xl px-4 py-3">
                      <span className="w-8 h-8 bg-accent/10 rounded-full flex items-center justify-center font-bold text-accent text-sm shrink-0">
                        {resumes[0].name?.charAt(0)?.toUpperCase() ?? '?'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-dark text-sm truncate">{resumes[0].name || 'Sem nome'}</p>
                      </div>
                      <Link href={`/dashboard/curriculos/${resumes[0].id}`} className="shrink-0 text-muted hover:text-accent transition-colors p-1">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                      </Link>
                    </div>
                  ) : (
                    <div className="relative" ref={resumeDropdownRef}>
                      <div className="flex items-center border border-border rounded-xl bg-surface hover:border-accent/40 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                        <button
                          type="button"
                          onClick={() => !loading && setResumeOpen((v) => !v)}
                          disabled={loading}
                          className="flex-1 flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium text-dark focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <span className="truncate">{resumes.find((r) => r.id === selectedResumeId)?.name || 'Selecione'}</span>
                          <svg
                            className={`w-3.5 h-3.5 text-muted shrink-0 transition-transform duration-200 ${resumeOpen ? 'rotate-180' : ''}`}
                            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                        {selectedResumeId && (
                          <>
                            <div className="w-px h-5 bg-border shrink-0" />
                            <Link href={`/dashboard/curriculos/${selectedResumeId}`} className="px-2.5 py-2.5 text-muted hover:text-accent transition-colors shrink-0">
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                              </svg>
                            </Link>
                          </>
                        )}
                      </div>
                      <div
                        className="absolute top-[calc(100%+4px)] left-0 w-full rounded-xl border border-border bg-surface py-1.5 z-50"
                        style={{
                          boxShadow: '0 8px 32px rgba(107,79,255,0.12), 0 2px 8px rgba(0,0,0,0.07)',
                          opacity: resumeOpen ? 1 : 0,
                          transform: resumeOpen ? 'translateY(0) scale(1)' : 'translateY(-6px) scale(0.97)',
                          transition: 'opacity 0.18s ease, transform 0.18s ease',
                          pointerEvents: resumeOpen ? 'auto' : 'none',
                        }}
                      >
                        {resumes.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => { setSelectedResumeId(r.id); setResumeOpen(false); }}
                            className={`block w-[calc(100%-8px)] mx-1 text-left px-4 py-2.5 text-sm font-medium transition-colors rounded-lg ${
                              selectedResumeId === r.id
                                ? 'text-accent font-semibold'
                                : 'text-muted hover:text-dark hover:bg-surface-muted'
                            }`}
                          >
                            {r.name || 'Sem nome'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!useCvProfiles && resumes.length === 0 && (
                <div className="bg-warning/10 border border-warning/20 rounded-xl px-4 py-3 text-sm text-dark">
                  Nenhum currículo cadastrado. Adicione um para que a análise de compatibilidade funcione corretamente.{' '}
                  <Link href="/dashboard/biblioteca" className="font-bold text-accent underline">
                    Ir para Meus Currículos →
                  </Link>
                </div>
              )}

              <div>
                <div className="flex justify-between items-baseline mb-2">
                  <label className="block font-bold text-dark">Descrição da Vaga</label>
                  <span className={`text-xs font-medium tabular-nums ${jobDescription.length < 20 ? 'text-muted' : 'text-success'}`}>
                    {jobDescription.length} car.{jobDescription.length < 20 ? ` (mín. 20)` : ''}
                  </span>
                </div>
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Cole aqui a descrição completa da vaga..."
                  className="w-full"
                  rows={8}
                  disabled={loading}
                  data-tutorial="input-job-description"
                />
              </div>

              <Button
                variant="primary"
                size="lg"
                onClick={handleAnalyze}
                disabled={loading || jobDescription.trim().length < 20 || !canAnalyze}
                isLoading={loading}
                className="w-full"
              >
                Analisar compatibilidade
              </Button>
              {canAnalyze && (
                <Link
                  href="/dashboard/vagas"
                  onClick={() => rememberResumeForJobSearch(selectedCvProfileId ?? selectedResumeId)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-accent/20 bg-accent/10 px-4 py-3 text-sm font-black text-accent hover:bg-accent/15 transition-colors"
                >
                  <Icon name="Briefcase" size={16} />
                  Quero ver vagas compativeis com este curriculo
                </Link>
              )}
              {analysisInProgress && (
                <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 text-amber-800 text-sm font-semibold flex items-center gap-2">
                  <span className="shrink-0">⏳</span>
                  <span>Análise já em andamento para este currículo e vaga. Aguarde alguns instantes e tente novamente.</span>
                </div>
              )}
              {error && !analysisInProgress && (
                <div className="bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 text-danger text-sm font-semibold">
                  {error.includes('409') || error.toLowerCase().includes('curriculo') ? (
                    <>Você ainda não tem um currículo cadastrado. <Link href="/dashboard/curriculos" className="underline font-bold">Criar agora</Link></>
                  ) : (
                    error
                  )}
                </div>
              )}
            </div>
          </Card>
        </ScrollReveal>

        <ScrollReveal delay={200} className="h-full hidden lg:block">
          <Card hoverable={false} className="h-full flex items-center justify-center shadow-lg">
            {loading ? (
              <AiLoadingPanel stageIdx={currentStep} />
            ) : cachedResult ? (
              <CacheHitPanel result={cachedResult} onView={handleViewCached} />
            ) : (
              <div className="flex flex-col items-center gap-6 px-4 py-8 w-full max-w-sm mx-auto text-center">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <defs>
                    <linearGradient id="searchGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#111827" />
                      <stop offset="100%" stopColor="#7c3aed" />
                    </linearGradient>
                  </defs>
                  <circle cx="11" cy="11" r="8" stroke="url(#searchGrad)" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" stroke="url(#searchGrad)" />
                </svg>
                <div className="space-y-2">
                  <p className="font-extrabold text-dark text-lg tracking-tight leading-snug">Descubra seu fit com a vaga</p>
                  <p className="text-sm font-medium text-muted/80 leading-relaxed tracking-wide">Cole a descrição completa ao lado. A análise cruza seu currículo com os requisitos da vaga e aponta exatamente onde você perde pontos.</p>
                </div>
                <ul className="space-y-3 text-left inline-flex flex-col items-start">
                  <li className="flex items-center gap-3 text-sm font-semibold text-muted tracking-wide">
                    <Icon name="CheckCircle2" size={16} className="text-accent shrink-0" />
                    Score de compatibilidade com a vaga
                  </li>
                  <li className="flex items-center gap-3 text-sm font-semibold text-muted tracking-wide">
                    <Icon name="Sparkles" size={16} className="text-accent shrink-0" />
                    Sugestões de melhoria personalizadas
                  </li>
                  <li className="flex items-center gap-3 text-sm font-semibold text-muted tracking-wide">
                    <Icon name="BarChart2" size={16} className="text-accent shrink-0" />
                    Análise ATS detalhada por critério
                  </li>
                </ul>
              </div>
            )}
          </Card>
        </ScrollReveal>
      </div>
    </div>
  );
}
