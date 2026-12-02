'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { GradientText } from '@/components/shared/GradientText';
import { Icon, IconName } from '@/components/shared/Icon';
import { getSafeErrorMessage } from '@/lib/error-messages';
import {
  getLinkedInLatestAnalysis,
  getLinkedInSnapshot,
  getMyCandidate,
  getMyMatchHistory,
  getMyProfile,
  getMyResumes,
} from '@/lib/api';
import {
  LinkedInAnalysisResponse,
  LinkedInSnapshotResponse,
  MatchRecord,
} from '@/lib/types';
import { useKanban } from '@/hooks/useKanban';
import { track } from '@/lib/analytics';
import { ProfileCompletionCard } from '@/components/dashboard/ProfileCompletionCard';

type NextAction = {
  icon: IconName;
  title: string;
  desc: string;
  cta: string;
  href: string;
};

type SecondaryAction = {
  icon: IconName;
  label: string;
  href: string;
};

function computeNextAction(
  history: MatchRecord[],
  linkedinSnapshot: LinkedInSnapshotResponse | null,
  linkedinAnalysis: LinkedInAnalysisResponse | null,
  avgScore: number | null,
): { primary: NextAction; secondaries: SecondaryAction[] } {
  const lastMatch = history.length > 0
    ? [...history].sort((a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime())[0]
    : null;

  if (history.length === 0) {
    return {
      primary: {
        icon: 'Search',
        title: 'Analise sua primeira vaga',
        desc: 'Cole a descrição de uma vaga e veja quanto seu currículo está compatível antes de se candidatar.',
        cta: 'Analisar vaga',
        href: '/dashboard/analisar',
      },
      secondaries: [
        { icon: 'Linkedin', label: 'Importar LinkedIn', href: '/dashboard/linkedin/import' },
        { icon: 'FileText', label: 'Criar currículo', href: '/dashboard/curriculos' },
      ],
    };
  }

  if (linkedinSnapshot && !linkedinAnalysis) {
    return {
      primary: {
        icon: 'Linkedin',
        title: 'LinkedIn importado sem diagnóstico',
        desc: 'Você importou seu perfil mas ainda não viu o diagnóstico de posicionamento e descoberta por recrutadores.',
        cta: 'Ver diagnóstico',
        href: '/dashboard/linkedin',
      },
      secondaries: [
        { icon: 'Search', label: 'Analisar vaga', href: '/dashboard/analisar' },
        { icon: 'Briefcase', label: 'Buscar vagas', href: '/dashboard/vagas' },
      ],
    };
  }

  if (avgScore !== null && avgScore < 55 && lastMatch) {
    return {
      primary: {
        icon: 'TrendingUp',
        title: 'Score médio abaixo de 55',
        desc: 'Veja as sugestões da análise mais recente para identificar o que ajustar no currículo antes da próxima candidatura.',
        cta: 'Ver sugestões',
        href: `/dashboard/historico/${lastMatch.matchId}`,
      },
      secondaries: [
        { icon: 'Search', label: 'Nova análise', href: '/dashboard/analisar' },
        { icon: 'Briefcase', label: 'Buscar vagas', href: '/dashboard/vagas' },
      ],
    };
  }

  if (linkedinAnalysis && linkedinAnalysis.result.overallScore < 60) {
    return {
      primary: {
        icon: 'Linkedin',
        title: 'LinkedIn com pontos de melhoria',
        desc: linkedinAnalysis.result.priorityActions?.[0] ?? 'Veja as recomendações para melhorar seu posicionamento e ser encontrado por recrutadores.',
        cta: 'Ver recomendações',
        href: `/dashboard/linkedin/${linkedinAnalysis.id}`,
      },
      secondaries: [
        { icon: 'Search', label: 'Analisar vaga', href: '/dashboard/analisar' },
        { icon: 'Briefcase', label: 'Buscar vagas', href: '/dashboard/vagas' },
      ],
    };
  }

  return {
    primary: {
      icon: 'Briefcase',
      title: 'Continue explorando oportunidades',
      desc: 'Busque vagas compatíveis com o seu perfil ou analise uma nova oportunidade que encontrou.',
      cta: 'Buscar vagas',
      href: '/dashboard/vagas',
    },
    secondaries: [
      { icon: 'Search', label: 'Analisar vaga', href: '/dashboard/analisar' },
      { icon: 'History', label: 'Ver histórico', href: '/dashboard/historico' },
    ],
  };
}

function NextBestAction({
  loading,
  history,
  linkedinSnapshot,
  linkedinAnalysis,
  avgScore,
}: {
  loading: boolean;
  history: MatchRecord[];
  linkedinSnapshot: LinkedInSnapshotResponse | null;
  linkedinAnalysis: LinkedInAnalysisResponse | null;
  avgScore: number | null;
}) {
  if (loading) return null;

  const { primary, secondaries } = computeNextAction(history, linkedinSnapshot, linkedinAnalysis, avgScore);

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <p className="mb-3 text-xs font-bold uppercase tracking-widest text-muted">Próxima ação</p>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10">
            <Icon name={primary.icon} size={18} strokeWidth={2} className="text-accent" />
          </div>
          <div className="min-w-0">
            <p className="font-bold leading-snug text-dark">{primary.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{primary.desc}</p>
          </div>
        </div>
        <Link
          href={primary.href}
          className="shrink-0"
          onClick={() => track('dashboard_next_action_clicked', { action: primary.href, type: 'primary' })}
        >
          <Button variant="primary" size="sm">{primary.cta}</Button>
        </Link>
      </div>
      {secondaries.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <span className="text-xs font-semibold text-muted/70">Também:</span>
          {secondaries.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              onClick={() => track('dashboard_next_action_clicked', { action: s.href, type: 'secondary' })}
            >
              <span className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted transition-colors hover:border-accent/40 hover:text-dark">
                <Icon name={s.icon} size={12} strokeWidth={2.5} />
                {s.label}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const linkedinSourceLabel: Record<string, string> = {
  SCRAPING: 'URL do LinkedIn',
  EXPORT: 'Arquivo exportado',
  MANUAL: 'Texto manual',
  RESUME: 'Curriculo cadastrado',
};

function scoreTone(score: number) {
  if (score >= 80) return { text: 'text-success', bar: '#16a34a' };
  if (score >= 60) return { text: 'text-warning', bar: '#d97706' };
  return { text: 'text-danger', bar: '#dc2626' };
}

function LinkedInScoreBar({ label, value }: { label: string; value: number }) {
  const tone = scoreTone(value);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-muted">{label}</span>
        <span className={`font-black tabular-nums ${tone.text}`}>{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${value}%`, background: tone.bar }}
        />
      </div>
    </div>
  );
}

function computeStreak(history: MatchRecord[]): number {
  if (history.length === 0) return 0;

  // Dias únicos com ao menos uma análise, ordenados do mais recente ao mais antigo
  const days = [
    ...new Set(history.map((m) => new Date(m.analyzedAt).toISOString().slice(0, 10))),
  ].sort().reverse();

  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterdayStr = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

  // Streak válido apenas se inclui hoje ou ontem
  if (days[0] !== todayStr && days[0] !== yesterdayStr) return 0;

  let streak = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1]).getTime();
    const curr = new Date(days[i]).getTime();
    const diffDays = Math.round((prev - curr) / 86_400_000);
    if (diffDays === 1) streak++;
    else break;
  }

  return streak;
}

export default function DashboardHome() {
  const [history, setHistory] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [firstName, setFirstName] = useState<string>('');
  const [linkedinLoading, setLinkedinLoading] = useState(true);
  const [linkedinSnapshot, setLinkedinSnapshot] = useState<LinkedInSnapshotResponse | null>(null);
  const [linkedinAnalysis, setLinkedinAnalysis] = useState<LinkedInAnalysisResponse | null>(null);
  const [linkedinExpanded, setLinkedinExpanded] = useState(false);
  const [resumeCount, setResumeCount] = useState<number | null>(null);

  useEffect(() => {
    getMyMatchHistory()
      .then(setHistory)
      .catch((err) => setError(getSafeErrorMessage(err, 'Não foi possível carregar o histórico do dashboard.')))
      .finally(() => setLoading(false));

    getMyResumes()
      .then((list) => setResumeCount(list.length))
      .catch(() => setResumeCount(0));

    Promise.allSettled([getLinkedInSnapshot(), getLinkedInLatestAnalysis()])
      .then(([snapshot, analysis]) => {
        if (snapshot.status === 'fulfilled') setLinkedinSnapshot(snapshot.value);
        if (analysis.status === 'fulfilled') setLinkedinAnalysis(analysis.value);
      })
      .finally(() => setLinkedinLoading(false));

    getMyProfile()
      .then((profile) => {
        const fullName = profile.name ?? '';

        if (fullName.trim() && !fullName.includes('@')) {
          const first = fullName.split(' ')[0] || '';
          setFirstName(first.charAt(0).toUpperCase() + first.slice(1).toLowerCase());
          return;
        }

        return getMyCandidate()
          .then((candidate) => {
            const candidateName = candidate.personalInfo?.name ?? '';
            const first = candidateName.split(' ')[0] || '';
            setFirstName(first.charAt(0).toUpperCase() + first.slice(1).toLowerCase());
          })
          .catch(() => {});
      })
      .catch(() => {
        getMyCandidate()
          .then((candidate) => {
            const candidateName = candidate.personalInfo?.name ?? '';
            const first = candidateName.split(' ')[0] || '';
            setFirstName(first.charAt(0).toUpperCase() + first.slice(1).toLowerCase());
          })
          .catch(() => {});
      });
  }, []);

  const { getCard } = useKanban(history);

  const avgScore = history.length
    ? Math.round(history.reduce((sum, match) => sum + match.overallScore, 0) / history.length)
    : null;

  const displayName = firstName || 'Striker';

  const heroSubtitle = history.length === 0
    ? 'Analise uma vaga para ver sua compatibilidade real antes de se candidatar.'
    : avgScore !== null && avgScore < 60
      ? 'Ainda há espaço para subir o score. Veja o que ajustar nas sugestões da análise mais recente.'
      : 'Continue analisando vagas e refine o currículo para cada oportunidade.';

  const activeMatches = history.filter((match) => !getCard(match.matchId).archived);
  const recentMatches = [...activeMatches]
    .sort((a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime())
    .slice(0, 3);

  const streak = !loading ? computeStreak(history) : 0;

  useEffect(() => {
    if (!loading && streak >= 2) {
      track('streak_displayed', { streak_days: streak });
    }
  }, [loading, streak]);

  const linkedinSummary = linkedinAnalysis?.result.recruiterSummary
    || linkedinAnalysis?.result.priorityActions?.[0]
    || 'Seu perfil ja tem uma base boa, mas ainda pode ficar mais claro para recrutadores.';

  return (
    <div className="space-y-4">
      <ScrollReveal>
        <div
          className="relative overflow-hidden rounded-2xl p-5 text-white sm:p-7"
          style={{
            background: 'linear-gradient(135deg, #3b1fa8 0%, #5a3dee 45%, #7c3aed 100%)',
            boxShadow: '0 8px 24px rgba(107,79,255,0.18), 0 2px 8px rgba(0,0,0,0.08)',
          }}
        >
          <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" style={{ opacity: 0.07 }}>
            <defs>
              <pattern id="dash-dots" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="1.5" fill="white" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dash-dots)" />
          </svg>
          <div
            aria-hidden
            className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)' }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-16 -right-16 h-64 w-64 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(107,79,255,0.55) 0%, transparent 70%)' }}
          />

          <div className="relative">
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-white/60">Bem-vindo de volta</p>
            <div className="flex flex-wrap items-center gap-3">
              <h1
                className="text-2xl font-bold leading-tight sm:text-4xl"
                style={{ fontFamily: 'var(--font-family-display)' }}
              >
                {displayName}
              </h1>
              {streak >= 2 && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm">
                  <Icon name="Zap" size={12} strokeWidth={2.5} />
                  {streak} dias seguidos
                </div>
              )}
            </div>
            <p className="mt-2 max-w-lg text-sm text-white/75">{heroSubtitle}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link href="/dashboard/analisar" className="sm:flex-none">
                <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#24164b] shadow-sm transition-colors hover:bg-white/90 sm:w-auto">
                  <Icon name="Search" size={15} strokeWidth={2.5} />
                  Analisar nova vaga
                </button>
              </Link>
              <Link href="/dashboard/meu-perfil" className="sm:flex-none">
                <button className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/15 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/25 sm:w-auto">
                  <Icon name="User" size={15} strokeWidth={2.5} />
                  Editar meu perfil
                </button>
              </Link>
            </div>
          </div>
        </div>
      </ScrollReveal>

      <ScrollReveal delay={60}>
        <NextBestAction
          loading={loading}
          history={activeMatches}
          linkedinSnapshot={linkedinSnapshot}
          linkedinAnalysis={linkedinAnalysis}
          avgScore={avgScore}
        />
      </ScrollReveal>

      <ScrollReveal delay={80}>
        <ProfileCompletionCard
          resumeCount={resumeCount}
          history={history}
          linkedinSnapshot={linkedinSnapshot}
          loading={loading || linkedinLoading}
        />
      </ScrollReveal>

      <div className="grid grid-cols-2 gap-4 sm:gap-5">
        <ScrollReveal delay={100}>
          <Link href="/dashboard/historico">
            <Card hoverable className="flex items-center justify-center py-4 transition-colors hover:border-accent/30">
              <span className="inline-flex flex-wrap items-baseline justify-center gap-2">
                <span className="font-black leading-none text-accent" style={{ fontFamily: 'var(--font-family-display)', fontSize: '3rem' }}>
                  {loading ? '—' : history.length}
                </span>
                <span className="text-base font-bold text-dark">vagas analisadas</span>
              </span>
            </Card>
          </Link>
        </ScrollReveal>

        <ScrollReveal delay={140}>
          <Link href="/dashboard/historico">
            <Card hoverable className="flex items-center justify-center py-4 transition-colors hover:border-accent/30">
              <span className="inline-flex flex-wrap items-baseline justify-center gap-2">
                <span className="font-black leading-none text-accent" style={{ fontFamily: 'var(--font-family-display)', fontSize: '3rem' }}>
                  {loading ? '—' : (avgScore ?? '—')}
                </span>
                <span className="text-base font-bold text-dark">score médio</span>
              </span>
            </Card>
          </Link>
        </ScrollReveal>
      </div>

      {/* Progresso por área */}
      <ScrollReveal delay={160}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Currículo */}
          <Link href="/dashboard/curriculos">
            <div className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition-all hover:border-accent/30 hover:shadow-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50">
                <Icon name="FileText" size={17} strokeWidth={2} className="text-violet-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-dark/50 uppercase tracking-wide">Currículo</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-dark">
                  {resumeCount === null ? '—' : resumeCount === 0 ? 'Nenhum criado' : `${resumeCount} criado${resumeCount > 1 ? 's' : ''}`}
                </p>
              </div>
              <Icon name="ChevronRight" size={14} strokeWidth={2.5} className="shrink-0 text-muted/40 transition-colors group-hover:text-accent" />
            </div>
          </Link>

          {/* LinkedIn */}
          <Link href={linkedinSnapshot ? '/dashboard/linkedin' : '/dashboard/linkedin/import'}>
            <div className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition-all hover:border-[#0077b5]/30 hover:shadow-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0077b5]/10">
                <Icon name="Linkedin" size={17} strokeWidth={2} className="text-[#0077b5]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-dark/50 uppercase tracking-wide">LinkedIn</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-dark">
                  {linkedinLoading
                    ? '—'
                    : linkedinAnalysis
                      ? `Score ${linkedinAnalysis.result.overallScore}`
                      : linkedinSnapshot
                        ? 'Importado, sem análise'
                        : 'Não importado'}
                </p>
              </div>
              <Icon name="ChevronRight" size={14} strokeWidth={2.5} className="shrink-0 text-muted/40 transition-colors group-hover:text-[#0077b5]" />
            </div>
          </Link>

          {/* Vagas */}
          <Link href={activeMatches.length > 0 ? '/dashboard/historico' : '/dashboard/vagas'}>
            <div className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition-all hover:border-accent/30 hover:shadow-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10">
                <Icon name="Briefcase" size={17} strokeWidth={2} className="text-accent" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-dark/50 uppercase tracking-wide">Vagas</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-dark">
                  {loading
                    ? '—'
                    : activeMatches.length === 0
                      ? 'Nenhuma análise'
                      : `${activeMatches.length} análise${activeMatches.length > 1 ? 's' : ''}`}
                </p>
              </div>
              <Icon name="ChevronRight" size={14} strokeWidth={2.5} className="shrink-0 text-muted/40 transition-colors group-hover:text-accent" />
            </div>
          </Link>
        </div>
      </ScrollReveal>

      <ScrollReveal delay={200}>
        <Card hoverable={false} className="overflow-hidden">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0077b5]/10">
                <Icon name="Linkedin" size={18} strokeWidth={2} className="text-[#0077b5]" />
              </div>
              <div className="min-w-0">
                <h2
                  className="text-lg font-bold leading-tight text-dark"
                  style={{ fontFamily: 'var(--font-family-display)' }}
                >
                  <GradientText>LinkedIn</GradientText>
                </h2>
                <p className="text-xs text-muted">Visão geral do perfil importado. Acesse para a análise completa.</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {linkedinSnapshot && linkedinAnalysis && (
                <button
                  type="button"
                  onClick={() => setLinkedinExpanded((current) => !current)}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-dark transition-colors hover:bg-surface-muted"
                >
                  {linkedinExpanded ? 'Minimizar' : 'Expandir'}
                  <Icon name={linkedinExpanded ? 'ChevronUp' : 'ChevronDown'} size={14} strokeWidth={2.5} />
                </button>
              )}
              <Link href={linkedinSnapshot ? '/dashboard/linkedin' : '/dashboard/linkedin/import'} className="shrink-0">
                <Button variant="secondary" size="sm">
                  {linkedinSnapshot ? 'Abrir LinkedIn' : 'Importar perfil'}
                </Button>
              </Link>
            </div>
          </div>

          {linkedinLoading && (
            <div className="pt-4">
              <LoadingSpinner message="Carregando dados do LinkedIn..." />
            </div>
          )}

          {!linkedinLoading && !linkedinSnapshot && (
            <div className="mt-4 rounded-2xl border border-border bg-surface-muted/70 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-dark">LinkedIn ainda não importado</p>
                  <p className="max-w-xl text-xs leading-relaxed text-muted">
                    Importe o perfil para acompanhar seu score de descoberta por recrutadores e as prioridades de melhoria.
                  </p>
                </div>
                <Link href="/dashboard/linkedin/import" className="shrink-0">
                  <Button variant="primary" size="sm">Importar LinkedIn</Button>
                </Link>
              </div>
            </div>
          )}

          {!linkedinLoading && linkedinSnapshot && !linkedinAnalysis && (
            <div className="mt-4 rounded-2xl border border-border bg-surface-muted/70 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="inline-flex items-center gap-2 rounded-full border border-accent/15 bg-accent/5 px-2.5 py-1 text-[11px] font-bold text-accent">
                    Perfil importado
                  </div>
                  <p className="text-sm font-bold text-dark">
                    Origem: {linkedinSourceLabel[linkedinSnapshot.source] ?? linkedinSnapshot.source}
                  </p>
                  <p className="truncate text-xs text-muted" suppressHydrationWarning>
                    Pronto desde {new Date(linkedinSnapshot.createdAt).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                    . Análise ainda não foi executada.
                  </p>
                </div>
                <Link href="/dashboard/linkedin" className="shrink-0">
                  <Button variant="primary" size="sm">Ver LinkedIn</Button>
                </Link>
              </div>
            </div>
          )}

          {!linkedinLoading && linkedinSnapshot && linkedinAnalysis && (
            <div className="mt-4 rounded-2xl border border-border bg-surface-muted/60 p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-start gap-4">
                  <div className="shrink-0">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-accent">Score</p>
                    <div className="flex items-end gap-2">
                      <span
                        className={`text-3xl font-black leading-none ${scoreTone(linkedinAnalysis.result.overallScore).text}`}
                        style={{ fontFamily: 'var(--font-family-display)' }}
                      >
                        {linkedinAnalysis.result.overallScore}
                      </span>
                      <span className="pb-0.5 text-xs font-semibold text-muted">/100</span>
                    </div>
                  </div>

                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap gap-2 text-[11px] text-muted">
                      <span className="rounded-full border border-border bg-surface-muted px-2.5 py-1 font-semibold text-muted">
                        {linkedinAnalysis.isReevaluation ? 'Reavaliação' : 'Análise inicial'}
                      </span>
                      <span className="rounded-full border border-border bg-surface-muted px-2.5 py-1 font-semibold text-muted">
                        {linkedinSourceLabel[linkedinSnapshot.source] ?? linkedinSnapshot.source}
                      </span>
                    </div>
                    <p className={`${linkedinExpanded ? '' : 'truncate'} text-sm leading-relaxed text-dark/75`}>
                      {linkedinSummary}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link href={`/dashboard/linkedin/${linkedinAnalysis.id}`}>
                    <Button variant="primary" size="sm">Ver analise</Button>
                  </Link>
                </div>
              </div>

              {linkedinExpanded && (
                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-border pt-4 xl:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
                  <div className="space-y-3">
                    <LinkedInScoreBar label="Descoberta" value={linkedinAnalysis.result.discoverabilityScore} />
                    <LinkedInScoreBar label="Posicionamento" value={linkedinAnalysis.result.positioningScore} />
                    <LinkedInScoreBar label="Completude" value={linkedinAnalysis.result.completenessScore} />
                  </div>

                  <div className="space-y-3">
                    {linkedinAnalysis.result.priorityActions?.length > 0 && (
                      <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-dark/45">Próximo passo sugerido</p>
                        <div className="rounded-2xl border border-accent/15 bg-accent/5 px-4 py-3 text-sm font-medium text-dark/75">
                          {linkedinAnalysis.result.priorityActions[0]}
                        </div>
                      </div>
                    )}

                    <p className="text-xs leading-relaxed text-muted" suppressHydrationWarning>
                      Atualizado em {new Date(linkedinAnalysis.createdAt).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                      .
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      </ScrollReveal>

      <ScrollReveal delay={160}>
        <Card hoverable={false}>
          <div className="mb-3 flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2.5">
                <Icon name="History" size={22} strokeWidth={2} className="shrink-0 text-accent" />
                <h2
                  className="text-xl font-bold leading-tight"
                  style={{ fontFamily: 'var(--font-family-display)' }}
                >
                  <GradientText>Histórico</GradientText>
                </h2>
              </div>
              <p className="text-xs text-muted">Análises mais recentes de compatibilidade com vagas.</p>
            </div>
            <Link href="/dashboard/historico" className="shrink-0">
              <Button variant="secondary" size="sm">Ver tudo</Button>
            </Link>
          </div>

          {loading && <LoadingSpinner message="Carregando historico..." />}

          {!loading && activeMatches.length === 0 && !error && (
            <div className="py-8 text-center text-muted">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted text-muted">
                <Icon name="History" size={24} strokeWidth={1.5} />
              </div>
              <p className="mb-1 font-medium text-dark">Nenhuma análise ainda</p>
              <p className="mb-4 text-sm">Analise uma vaga para ver o score de compatibilidade com o seu currículo.</p>
              <Link href="/dashboard/analisar">
                <Button variant="primary" size="md">Analisar uma vaga</Button>
              </Link>
            </div>
          )}

          {!loading && recentMatches.length > 0 && (
            <div className="flex flex-col gap-2">
              {recentMatches.map((match) => {
                const score = match.overallScore;
                const scoreColor = score >= 80 ? 'text-success' : score >= 60 ? 'text-warning' : 'text-danger';

                return (
                  <Link
                    key={match.matchId}
                    href={`/dashboard/historico/${match.matchId}`}
                    className="group flex items-center gap-3 rounded-xl border border-border px-3 py-3 transition-all duration-150 hover:border-border-hover hover:bg-surface-muted"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold leading-snug text-dark">
                        {match.jobTitle || 'Vaga sem título'}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {match.companyName || 'Empresa não informada'}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-black tabular-nums ${scoreColor}`}
                      style={{ fontFamily: 'var(--font-family-display)' }}
                    >
                      {score}
                    </span>
                    <Icon
                      name="ChevronRight"
                      size={14}
                      strokeWidth={2.5}
                      className="shrink-0 text-muted transition-colors group-hover:text-dark"
                    />
                  </Link>
                );
              })}
            </div>
          )}
        </Card>
      </ScrollReveal>
    </div>
  );
}
