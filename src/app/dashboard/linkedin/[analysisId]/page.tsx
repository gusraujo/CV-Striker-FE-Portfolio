'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Icon } from '@/components/shared/Icon';
import { ScoreCircle } from '@/components/shared/ScoreCircle';
import { getLinkedInAnalysis } from '@/lib/api';
import { getSafeErrorMessage } from '@/lib/error-messages';
import { LinkedInAnalysisResponse, LinkedInExperienceBreakdown } from '@/lib/types';

type TabId = 'analise' | 'experiencias' | 'aplicar' | 'resumo';

const tabs: { id: TabId; label: string; shortLabel: string }[] = [
  { id: 'analise',      label: 'Diagnóstico',          shortLabel: 'Diagnóstico' },
  { id: 'experiencias', label: 'Minhas experiências',  shortLabel: 'Experiências' },
  { id: 'aplicar',      label: 'Aplicar com melhorias', shortLabel: 'Aplicar' },
  { id: 'resumo',       label: 'Visão do recrutador',  shortLabel: 'Resumo' },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function ScoreBar({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  const color = value >= 80 ? '#16a34a' : value >= 60 ? '#d97706' : '#dc2626';
  return (
    <div className={`space-y-1.5 ${highlight ? 'rounded-xl bg-danger/5 border border-danger/20 px-3 py-2.5 -mx-3' : ''}`}>
      <div className="flex items-center justify-between text-sm">
        <span className={`font-medium ${highlight ? 'text-danger font-semibold' : 'text-muted'}`}>
          {highlight && <Icon name="AlertTriangle" size={11} strokeWidth={2.5} className="inline mr-1.5 mb-0.5" />}
          {label}
        </span>
        <span className="font-bold" style={{ color }}>{value}</span>
      </div>
      <div className="h-2 bg-border rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

function SectionBlock({ title, text }: { title: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <button onClick={() => setOpen(v => !v)} className="w-full text-left">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-bold text-dark">{title}</p>
        <Icon
          name={open ? 'ChevronUp' : 'ChevronDown'}
          size={13}
          strokeWidth={2.5}
          className="text-muted shrink-0 mt-0.5"
        />
      </div>
      <p className={`text-sm text-dark/70 leading-relaxed mt-1.5 ${!open ? 'line-clamp-2' : ''}`}>{text}</p>
    </button>
  );
}

function BulletList({ items, variant = 'default' }: { items: string[]; variant?: 'default' | 'action' | 'warning' }) {
  const iconName = variant === 'action' ? 'ArrowRight' : variant === 'warning' ? 'AlertTriangle' : 'CheckCircle2';
  const iconClass = variant === 'action' ? 'text-accent' : variant === 'warning' ? 'text-warning' : 'text-success';
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5 text-sm text-dark/80">
          <Icon name={iconName} size={14} strokeWidth={2.5} className={`${iconClass} mt-0.5 shrink-0`} />
          <span className="leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function StepBadge({ n }: { n: number }) {
  return (
    <div className="w-7 h-7 rounded-full bg-accent text-white text-xs font-black flex items-center justify-center shrink-0">
      {n}
    </div>
  );
}

function CopyBlock({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }
  return (
    <div className="relative bg-surface-muted rounded-xl p-4 border border-border">
      <p className="text-sm text-dark/80 leading-relaxed whitespace-pre-wrap pr-20">{content}</p>
      <button
        onClick={copy}
        className="absolute top-3 right-3 flex items-center gap-1.5 text-xs text-muted hover:text-accent transition-colors px-2 py-1 rounded-lg hover:bg-accent/10"
      >
        <Icon name={copied ? 'Check' : 'Clipboard'} size={12} strokeWidth={2.5} />
        {copied ? 'Copiado!' : 'Copiar'}
      </button>
    </div>
  );
}

function ImpactBadge({ level }: { level: 'FRACO' | 'MÉDIO' | 'FORTE' }) {
  const styles = {
    FRACO:  'bg-danger/10 text-danger border-danger/20',
    MÉDIO:  'bg-warning/10 text-warning border-warning/20',
    FORTE:  'bg-success/10 text-success border-success/20',
  };
  return (
    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${styles[level]}`}>
      {level}
    </span>
  );
}

function ExperienceCard({ exp, index }: { exp: LinkedInExperienceBreakdown; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-border rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-4 px-5 py-4 bg-surface hover:bg-surface-muted transition-colors text-left"
      >
        <div className="w-8 h-8 rounded-xl bg-accent/10 flex items-center justify-center shrink-0 text-xs font-black text-accent">
          {index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-dark truncate">{exp.role}</p>
          <p className="text-xs text-muted mt-0.5">{exp.company} · {exp.seniorityPerceived}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <ImpactBadge level={exp.impactLevel} />
          {exp.improvements.length > 0 && (
            <span className="text-[10px] font-semibold text-warning whitespace-nowrap hidden sm:inline">
              {exp.improvements.length} {exp.improvements.length === 1 ? 'melhoria' : 'melhorias'}
            </span>
          )}
          {exp.hasMetrics && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20 hidden sm:inline">
              Métricas
            </span>
          )}
          <Icon name={open ? 'ChevronUp' : 'ChevronDown'} size={14} strokeWidth={2.5} className="text-muted" />
        </div>
      </button>

      {open && (
        <div className="border-t border-border px-5 py-5 space-y-5 bg-surface-muted/40">
          {exp.improvements.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-warning">O que melhorar</p>
              <BulletList items={exp.improvements} variant="warning" />
            </div>
          )}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-accent">Versão sugerida</p>
            <CopyBlock content={exp.rewrittenSummary} />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function LinkedInAnalysisPage() {
  const params = useParams();
  const analysisId = params.analysisId as string;

  const [analysis, setAnalysis] = useState<LinkedInAnalysisResponse | null>(null);
  const [parentAnalysis, setParentAnalysis] = useState<LinkedInAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('analise');
  const [tabPill, setTabPill] = useState(false);

  useEffect(() => {
    getLinkedInAnalysis(analysisId)
      .then(async (a) => {
        setAnalysis(a);
        if (a.isReevaluation && a.parentAnalysisId) {
          getLinkedInAnalysis(a.parentAnalysisId).then(setParentAnalysis).catch(() => null);
        }
      })
      .catch((err) => setError(getSafeErrorMessage(err, 'Não foi possível carregar a análise.')))
      .finally(() => setLoading(false));
  }, [analysisId]);

  const activeTabIndex = tabs.findIndex((t) => t.id === activeTab);

  if (loading) return <LoadingSpinner message="Carregando análise..." />;
  if (error || !analysis) {
    return (
      <div className="space-y-4">
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold text-sm">
          {error ?? 'Análise não encontrada.'}
        </div>
        <Link href="/dashboard/linkedin">
          <Button variant="secondary" size="sm">
            <Icon name="ArrowLeft" size={14} strokeWidth={2.5} />
            Voltar
          </Button>
        </Link>
      </div>
    );
  }

  const { result } = analysis;
  const experienceBullets = result.rewrittenExperienceBullets ?? [];
  const recommendedSkills = result.recommendedSkills ?? [];
  const breakdown = result.experienceBreakdown ?? [];
  const hasExperiences = experienceBullets.length > 0;
  const hasSkills = recommendedSkills.length > 0;

  // Dimensão com menor score (maior gap)
  const dims = [
    { label: 'Descoberta e SEO',       value: result.discoverabilityScore },
    { label: 'Posicionamento',          value: result.positioningScore },
    { label: 'Completude do perfil',    value: result.completenessScore },
  ];
  const weakestDim = dims.reduce((a, b) => a.value < b.value ? a : b);

  // Tem conteúdo consolidado para a card de perfil
  const hasProfileCard =
    result.careerProgressionAnalysis ||
    result.narrativeConsistency ||
    (result.senioritySignals?.length ?? 0) > 0 ||
    (result.authorityIndicators?.length ?? 0) > 0 ||
    result.strengths.length > 0 ||
    (result.weaknesses?.length ?? 0) > 0;

  function goToTab(tab: TabId) { setActiveTab(tab); setTabPill(true); }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={analysis.isReevaluation ? 'Reavaliação' : 'Análise LinkedIn'}
        title="Resultado da análise"
        subtitle={new Date(analysis.createdAt).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/dashboard/linkedin">
              <Button variant="secondary" size="sm">
                <Icon name="ArrowLeft" size={14} strokeWidth={2.5} />
                Voltar
              </Button>
            </Link>
            <Link href={`/dashboard/linkedin/melhorar?from=${analysisId}`}>
              <Button variant="primary" size="sm">
                <Icon name="PenLine" size={14} strokeWidth={2.5} />
                Editar e reavaliar
              </Button>
            </Link>
          </div>
        }
      />

      {/* ── Score overview ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card hoverable={false} className="flex flex-col items-center justify-center py-8 gap-3">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Pontuação geral</p>
          <ScoreCircle score={result.overallScore} size="lg" />
          {parentAnalysis && (() => {
            const delta = result.overallScore - parentAnalysis.result.overallScore;
            const isPositive = delta > 0;
            const isNeutral = delta === 0;
            return (
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
                isNeutral
                  ? 'bg-border/40 text-muted border-border'
                  : isPositive
                    ? 'bg-success/10 text-success border-success/25'
                    : 'bg-danger/10 text-danger border-danger/25'
              }`}>
                <Icon
                  name={isNeutral ? 'Minus' : isPositive ? 'TrendingUp' : 'TrendingDown'}
                  size={12}
                  strokeWidth={2.5}
                />
                {isNeutral ? 'Sem variação' : `${isPositive ? '+' : ''}${delta} pts vs. análise anterior`}
              </div>
            );
          })()}
          {result.targetRoleSignal && (
            <p className="text-xs text-muted text-center px-2 leading-relaxed italic">
              {result.targetRoleSignal}
            </p>
          )}
        </Card>

        <Card hoverable={false} className="lg:col-span-2 space-y-4">
          <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
            Detalhamento por dimensão
          </p>
          <div className="space-y-3">
            {dims.map((d) => (
              <ScoreBar
                key={d.label}
                label={d.label}
                value={d.value}
                highlight={d.label === weakestDim.label && weakestDim.value < 70}
              />
            ))}
          </div>
          <div className="pt-2 border-t border-border flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
            <button
              onClick={() => goToTab('aplicar')}
              className="flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
            >
              <Icon name="Clipboard" size={14} strokeWidth={2.5} />
              Aplicar melhorias
            </button>
            {breakdown.length > 0 && (
              <button
                onClick={() => goToTab('experiencias')}
                className="flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-dark hover:underline"
              >
                <Icon name="Briefcase" size={14} strokeWidth={2.5} />
                Ver experiências
              </button>
            )}
          </div>
        </Card>
      </div>

      {/* ── Visão do recrutador — sempre visível ────────────────────────────── */}
      {result.recruiterSummary && (
        <div className="rounded-2xl border border-border bg-surface-muted/50 px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1.5">
                Como um recrutador lê seu perfil hoje
              </p>
              <p className="text-sm text-dark/75 leading-relaxed italic line-clamp-2">
                &ldquo;{result.recruiterSummary}&rdquo;
              </p>
            </div>
            <button
              onClick={() => goToTab('resumo')}
              className="shrink-0 text-xs font-semibold text-accent hover:underline whitespace-nowrap mt-0.5"
            >
              Ver completo →
            </button>
          </div>
        </div>
      )}

      {/* ── Tabs ──────────────────────────────────────────────────────────── */}
      <div className="bg-surface-muted rounded-xl p-1">
        <div
          className="relative grid w-full"
          style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}
        >
          <div
            style={{
              position: 'absolute', top: 0, bottom: 0, left: 0,
              width: `${100 / tabs.length}%`,
              background: 'var(--color-surface)',
              borderRadius: 8,
              boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
              transform: `translateX(${activeTabIndex * 100}%)`,
              transition: tabPill ? 'transform 260ms cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
              pointerEvents: 'none',
            }}
          />
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => goToTab(tab.id)}
              className={`relative z-10 px-2 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-center whitespace-nowrap transition-colors leading-tight ${
                activeTab === tab.id ? 'text-dark' : 'text-muted hover:text-dark'
              }`}
            >
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Tab: Diagnóstico ──────────────────────────────────────────────── */}
      {activeTab === 'analise' && (
        <div className="space-y-4">

          {/* O que melhorar primeiro */}
          {result.priorityActions.length > 0 && (
            <Card hoverable={false} className="space-y-4 border-accent/25 bg-accent/5">
              <div className="flex items-center gap-2">
                <Icon name="Sparkles" size={15} strokeWidth={2} className="text-accent shrink-0" />
                <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                  O que melhorar primeiro
                </p>
              </div>
              <BulletList items={result.priorityActions} variant="action" />
              <div className="pt-2 border-t border-accent/20">
                <button
                  onClick={() => goToTab('aplicar')}
                  className="flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                >
                  <Icon name="ArrowRight" size={12} strokeWidth={2.5} />
                  Ir para o guia de aplicação passo a passo
                </button>
              </div>
            </Card>
          )}

          {/* Diagnóstico por seção — accordion */}
          <Card hoverable={false} className="space-y-4">
            <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
              Diagnóstico por seção
            </p>
            <p className="text-xs text-muted -mt-1">Clique em cada seção para expandir a análise completa.</p>
            <div className="space-y-3 divide-y divide-border">
              <div className="pt-0"><SectionBlock title="Headline" text={result.headlineAnalysis} /></div>
              <div className="pt-3"><SectionBlock title="Sobre (About)" text={result.aboutAnalysis} /></div>
              <div className="pt-3"><SectionBlock title="Experiências" text={result.experienceAnalysis} /></div>
              <div className="pt-3"><SectionBlock title="Competências" text={result.skillsAnalysis} /></div>
            </div>
          </Card>

          {/* Keywords ausentes */}
          {(result.keywordGaps?.length ?? 0) > 0 && (
            <Card hoverable={false} className="space-y-3 border-warning/25 bg-warning/5">
              <div className="flex items-start gap-2">
                <Icon name="Tag" size={15} strokeWidth={2.5} className="text-warning mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-dark">Palavras-chave ausentes</p>
                  <p className="text-xs text-muted mt-0.5">Inclua-as no Headline, Sobre ou Competências para aparecer em mais buscas.</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {result.keywordGaps.map((kw) => (
                  <span key={kw} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-warning/10 text-warning border border-warning/20">
                    {kw}
                  </span>
                ))}
              </div>
            </Card>
          )}

          {/* Perfil e narrativa — card consolidado */}
          {hasProfileCard && (
            <Card hoverable={false} className="space-y-5">
              <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                Perfil e narrativa
              </p>

              {result.strengths.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-success">Pontos fortes</p>
                  <BulletList items={result.strengths} />
                </div>
              )}

              {(result.weaknesses?.length ?? 0) > 0 && (
                <>
                  {result.strengths.length > 0 && <div className="border-t border-border" />}
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-widest text-danger">Pontos fracos</p>
                    <BulletList items={result.weaknesses!} variant="warning" />
                  </div>
                </>
              )}

              {(result.careerProgressionAnalysis || result.narrativeConsistency) && (
                <>
                  {result.strengths.length > 0 && <div className="border-t border-border" />}
                  <div className="space-y-4">
                    <p className="text-xs font-bold uppercase tracking-widest text-muted">Posicionamento</p>
                    {result.careerProgressionAnalysis && (
                      <SectionBlock title="Progressão de carreira" text={result.careerProgressionAnalysis} />
                    )}
                    {result.narrativeConsistency && (
                      <SectionBlock title="Consistência narrativa" text={result.narrativeConsistency} />
                    )}
                  </div>
                </>
              )}

              {(result.senioritySignals?.length ?? 0) > 0 && (
                <>
                  <div className="border-t border-border" />
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-widest text-muted">Sinais de senioridade</p>
                    <BulletList items={result.senioritySignals!} />
                  </div>
                </>
              )}

              {(result.authorityIndicators?.length ?? 0) > 0 && (
                <>
                  <div className="border-t border-border" />
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-widest text-accent">Indicadores de autoridade</p>
                    <BulletList items={result.authorityIndicators!} />
                  </div>
                </>
              )}
            </Card>
          )}
        </div>
      )}

      {/* ── Tab: Minhas experiências ──────────────────────────────────────── */}
      {activeTab === 'experiencias' && (
        <div className="space-y-4">
          {breakdown.length === 0 ? (
            <Card hoverable={false} className="text-center py-10">
              <p className="text-sm text-muted">
                Análise por experiência disponível a partir da próxima análise.
              </p>
            </Card>
          ) : (
            <>
              <div className="flex items-center gap-3 text-xs text-muted px-1">
                <span>
                  {breakdown.length} experiência{breakdown.length !== 1 ? 's' : ''} analisada{breakdown.length !== 1 ? 's' : ''}.
                </span>
                <span>Clique em cada cargo para ver melhorias e versão sugerida.</span>
              </div>
              {breakdown.map((exp, i) => (
                <ExperienceCard key={i} exp={exp} index={i} />
              ))}
            </>
          )}
        </div>
      )}

      {/* ── Tab: Aplicar agora ────────────────────────────────────────────── */}
      {activeTab === 'aplicar' && (
        <div className="space-y-5">
          <Card hoverable={false} className="bg-accent/5 border-accent/20">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
                <Icon name="ClipboardList" size={18} strokeWidth={2} className="text-accent" />
              </div>
              <div>
                <p className="font-bold text-dark">Guia de aplicação passo a passo</p>
                <p className="text-sm text-muted mt-1 leading-relaxed">
                  Copie cada texto e cole diretamente no LinkedIn. Após aplicar, clique em <strong>Editar e reavaliar</strong> para medir a evolução.
                </p>
              </div>
            </div>
          </Card>

          <Card hoverable={false} className="space-y-7">
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <StepBadge n={1} />
                <div>
                  <p className="text-sm font-bold text-dark">Headline</p>
                  <p className="text-xs text-muted mt-0.5">
                    LinkedIn → Editar perfil → <strong>Intro</strong> → campo <em>Headline</em>
                  </p>
                </div>
              </div>
              <CopyBlock content={result.rewrittenHeadline} />
            </div>

            <div className="border-t border-border" />

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <StepBadge n={2} />
                <div>
                  <p className="text-sm font-bold text-dark">Sobre (About)</p>
                  <p className="text-xs text-muted mt-0.5">
                    LinkedIn → lápis na seção <strong>Sobre</strong>
                  </p>
                </div>
              </div>
              <CopyBlock content={result.rewrittenAbout} />
            </div>

            {hasExperiences && (
              <>
                <div className="border-t border-border" />
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <StepBadge n={3} />
                    <div>
                      <p className="text-sm font-bold text-dark">Bullets — Experiência mais recente</p>
                      <p className="text-xs text-muted mt-0.5">
                        LinkedIn → <strong>Experiência</strong> → lápis do cargo mais recente → <em>Descrição</em>
                      </p>
                    </div>
                  </div>
                  <CopyBlock content={experienceBullets.join('\n')} />
                  {breakdown.length > 0 && (
                    <p className="text-xs text-muted">
                      Para outros cargos, veja a aba <strong>Minhas experiências</strong> — cada um tem sua versão sugerida.
                    </p>
                  )}
                </div>
              </>
            )}

            {hasSkills && (
              <>
                <div className="border-t border-border" />
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <StepBadge n={hasExperiences ? 4 : 3} />
                    <div>
                      <p className="text-sm font-bold text-dark">Competências para adicionar</p>
                      <p className="text-xs text-muted mt-0.5">
                        LinkedIn → <strong>Adicionar seção</strong> → <em>Competências</em>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {recommendedSkills.map((skill) => (
                      <span key={skill} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-accent/10 text-accent border border-accent/20">
                        {skill}
                      </span>
                    ))}
                  </div>
                  <CopyBlock content={recommendedSkills.join(', ')} />
                </div>
              </>
            )}
          </Card>

          {(result.keywordGaps?.length ?? 0) > 0 && (
            <Card hoverable={false} className="space-y-3 border-warning/30 bg-warning/5">
              <div className="flex items-start gap-2">
                <Icon name="Tag" size={15} strokeWidth={2.5} className="text-warning mt-0.5 shrink-0" />
                <p className="text-sm font-semibold text-dark">Distribua estas keywords no perfil</p>
              </div>
              <p className="text-xs text-muted">Inclua-as naturalmente no Headline, Sobre ou Competências.</p>
              <div className="flex flex-wrap gap-2">
                {result.keywordGaps.map((kw) => (
                  <span key={kw} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-warning/10 text-warning border border-warning/20">
                    {kw}
                  </span>
                ))}
              </div>
            </Card>
          )}

          <Card hoverable={false} className="border-accent/30 bg-accent/5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                <Icon name="PenLine" size={20} strokeWidth={2} className="text-accent" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-dark">Prefere editar aqui e reavaliar direto?</p>
                <p className="text-sm text-muted mt-0.5 leading-relaxed">
                  Ajuste os textos sugeridos no editor e gere uma nova análise sem sair da plataforma.
                </p>
              </div>
              <Link href={`/dashboard/linkedin/melhorar?from=${analysisId}`} className="shrink-0">
                <Button variant="primary" size="sm">
                  <Icon name="PenLine" size={14} strokeWidth={2.5} />
                  Editar e reavaliar
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      )}

      {/* ── Tab: Visão do recrutador ──────────────────────────────────────── */}
      {activeTab === 'resumo' && (
        <div className="space-y-4">
          <Card hoverable={false} className="space-y-4">
            <div>
              <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                Como um recrutador lê seu perfil hoje
              </p>
              <p className="text-sm text-muted mt-1 leading-relaxed">
                Síntese gerada pela IA na perspectiva de um recrutador briefando um hiring manager — antes de qualquer melhoria.
              </p>
            </div>
            <div className="bg-surface-muted rounded-xl p-5 border border-border">
              {result.recruiterSummary ? (
                <p className="text-sm text-dark/80 leading-relaxed italic" style={{ fontFamily: 'var(--font-family-display)' }}>
                  &ldquo;{result.recruiterSummary}&rdquo;
                </p>
              ) : (
                <p className="text-sm text-muted italic">Nenhuma síntese gerada para esta análise.</p>
              )}
            </div>
          </Card>

          <Card hoverable={false} className="border-accent/25 bg-accent/5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1">
                <p className="font-bold text-dark text-sm">Pronto para mudar essa percepção?</p>
                <p className="text-xs text-muted mt-0.5 leading-relaxed">
                  Abra o editor, ajuste os textos sugeridos e reavalie com um novo score.
                </p>
              </div>
              <Link href={`/dashboard/linkedin/melhorar?from=${analysisId}`} className="shrink-0">
                <Button variant="primary" size="sm">
                  <Icon name="PenLine" size={14} strokeWidth={2.5} />
                  Editar e reavaliar
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
