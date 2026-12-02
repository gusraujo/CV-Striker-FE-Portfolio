'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Icon } from '@/components/shared/Icon';
import { ScoreCircle } from '@/components/shared/ScoreCircle';
import { ProGate } from '@/components/shared/ProGate';
import { usePlan } from '@/hooks/usePlan';
import { getSafeErrorMessage } from '@/lib/error-messages';
import {
  getLinkedInSnapshot,
  getLinkedInLatestAnalysis,
  listLinkedInAnalyses,
  analyzeLinkedInProfile,
} from '@/lib/api';
import {
  LinkedInSnapshotResponse,
  LinkedInAnalysisResponse,
  LinkedInAnalysisSummaryResponse,
} from '@/lib/types';

const sourceLabel: Record<string, string> = {
  SCRAPING: 'URL do LinkedIn',
  EXPORT: 'Arquivo exportado',
  MANUAL: 'Texto manual',
  RESUME: 'Currículo cadastrado',
};


function ScoreBar({ label, value }: { label: string; value: number }) {
  const color = value >= 80 ? '#16a34a' : value >= 60 ? '#d97706' : '#dc2626';
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted font-medium">{label}</span>
        <span className="font-bold" style={{ color }}>{value}</span>
      </div>
      <div className="h-1.5 bg-border rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
    </div>
  );
}

export default function LinkedInPage() {
  const router = useRouter();
  const { plan, loading: planLoading } = usePlan();
  const [snapshot, setSnapshot] = useState<LinkedInSnapshotResponse | null>(null);
  const [latestAnalysis, setLatestAnalysis] = useState<LinkedInAnalysisResponse | null>(null);
  const [analyses, setAnalyses] = useState<LinkedInAnalysisSummaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [snap, latest, list] = await Promise.allSettled([
          getLinkedInSnapshot(),
          getLinkedInLatestAnalysis(),
          listLinkedInAnalyses(),
        ]);
        if (snap.status === 'fulfilled') setSnapshot(snap.value);
        if (latest.status === 'fulfilled') setLatestAnalysis(latest.value);
        if (list.status === 'fulfilled') setAnalyses(list.value);
      } catch (err) {
        setError(getSafeErrorMessage(err, 'Não foi possível carregar os dados do LinkedIn.'));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleAnalyze() {
    setAnalyzing(true);
    try {
      const result = await analyzeLinkedInProfile();
      router.push(`/dashboard/linkedin/${result.id}`);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível analisar o perfil agora.'));
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading || planLoading) return <LoadingSpinner message="Carregando..." />;
  if (plan === 'free') return (
    <ProGate
      feature="Otimizar LinkedIn"
      description="Analise seu perfil LinkedIn com IA, descubra gaps em relação a vagas-alvo e receba sugestões priorizadas de melhoria."
    />
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Otimização"
        title="LinkedIn"
        subtitle="Analise seu perfil, aplique as sugestões da IA e evolua seu score"
        actions={
          snapshot ? (
            <Link href="/dashboard/linkedin/import">
              <Button variant="secondary" size="sm">
                <Icon name="Upload" size={14} strokeWidth={2.5} />
                Reimportar perfil
              </Button>
            </Link>
          ) : undefined
        }
      />

      {error && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold text-sm">{error}</div>
      )}

      {/* Estado 1: sem snapshot */}
      {!snapshot && (
        <Card hoverable={false} className="text-center py-16">
          <div className="flex flex-col items-center gap-4 max-w-sm mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-[#0077b5]/10 flex items-center justify-center">
              <Icon name="Linkedin" size={32} strokeWidth={1.5} className="text-[#0077b5]" />
            </div>
            <div>
              <p className="font-bold text-dark text-lg" style={{ fontFamily: 'var(--font-family-display)' }}>
                Nenhum perfil importado
              </p>
              <p className="text-sm text-muted mt-1.5 leading-relaxed">
                Importe seu perfil para receber uma pontuação detalhada, diagnóstico por seção e um guia completo de melhorias para aplicar diretamente no LinkedIn.
              </p>
            </div>
            <Link href="/dashboard/linkedin/import">
              <Button variant="primary" size="lg">
                <Icon name="Linkedin" size={16} strokeWidth={2.5} />
                Importar perfil LinkedIn
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {/* Estado 2: snapshot sem análise */}
      {snapshot && !latestAnalysis && (
        <div className="space-y-4">
          <Card hoverable={false}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-[#0077b5]/10 flex items-center justify-center shrink-0">
                <Icon name="Linkedin" size={28} strokeWidth={1.5} className="text-[#0077b5]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                  Perfil importado
                </p>
                <p className="text-sm text-muted mt-0.5">
                  Origem: {sourceLabel[snapshot.source] ?? snapshot.source}
                  {' · '}
                  {new Date(snapshot.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                </p>
                {snapshot.profileUrl && (
                  <p className="text-xs text-muted mt-0.5 truncate">{snapshot.profileUrl}</p>
                )}
              </div>
              <div className="shrink-0">
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleAnalyze}
                  isLoading={analyzing}
                  disabled={analyzing}
                >
                  <Icon name="Sparkles" size={15} strokeWidth={2.5} />
                  Analisar LinkedIn
                </Button>
              </div>
            </div>
          </Card>

          <Card hoverable={false} className="bg-accent/5 border-accent/20">
            <div className="flex items-start gap-3">
              <Icon name="AlertCircle" size={16} strokeWidth={2} className="text-accent mt-0.5 shrink-0" />
              <p className="text-sm text-dark/70 leading-relaxed">
                Incluído no Pro com uso ilimitado. Receba diagnóstico por seção, pontuação detalhada e textos prontos para aplicar no LinkedIn.
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* Estado 3: com análise */}
      {snapshot && latestAnalysis && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card hoverable={false} className="lg:col-span-1 flex flex-col items-center justify-center py-8 gap-4">
              <p className="text-xs font-bold uppercase tracking-widest text-accent">Pontuação atual</p>
              <ScoreCircle score={latestAnalysis.result.overallScore} size="lg" />
              <p className="text-xs text-muted text-center">
                {latestAnalysis.isReevaluation ? 'Reavaliação' : 'Análise inicial'}
                {' · '}
                {new Date(latestAnalysis.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
              </p>
            </Card>

            <Card hoverable={false} className="lg:col-span-2 space-y-4">
              <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                Detalhamento
              </p>
              <div className="space-y-3">
                  <ScoreBar label="Descoberta e SEO" value={latestAnalysis.result.discoverabilityScore} />
                <ScoreBar label="Posicionamento e narrativa" value={latestAnalysis.result.positioningScore} />
                <ScoreBar label="Completude do perfil" value={latestAnalysis.result.completenessScore} />
              </div>
              <div className="pt-2 border-t border-border flex flex-col sm:flex-row sm:items-center gap-2 mt-2">
                <Link href={`/dashboard/linkedin/${latestAnalysis.id}`}>
                  <Button variant="primary" size="md">
                    <Icon name="ChevronRight" size={15} strokeWidth={2.5} />
                    Ver análise completa
                  </Button>
                </Link>
                <Link href="/dashboard/linkedin/import">
                  <Button variant="secondary" size="sm">
                    <Icon name="Upload" size={14} strokeWidth={2.5} />
                    Reimportar após melhorias
                  </Button>
                </Link>
              </div>
            </Card>
          </div>

          {/* Dica de próximo passo */}
          <Card hoverable={false} className="border-accent/20 bg-accent/5">
            <div className="flex items-start gap-3">
              <Icon name="Sparkles" size={16} strokeWidth={2} className="text-accent mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-dark">Como subir seu score</p>
                <p className="text-sm text-muted mt-0.5 leading-relaxed">
                  Abra a análise completa e vá até a aba <strong>Aplicar no LinkedIn</strong>. Lá você encontra textos prontos para copiar e colar em cada seção do perfil — Headline, Sobre, Experiências e Competências. Após aplicar, reimporte o perfil e analise novamente.
                </p>
              </div>
            </div>
          </Card>

          {/* Histórico */}
          {analyses.length > 0 && (
            <div>
              <p className="text-sm font-bold text-dark mb-3" style={{ fontFamily: 'var(--font-family-display)' }}>
                Histórico de análises
              </p>
              <div className="border border-border rounded-2xl overflow-hidden divide-y divide-border">
                {[...analyses]
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map((a) => (
                    <Link
                      key={a.id}
                      href={`/dashboard/linkedin/${a.id}`}
                      className="flex items-center gap-4 px-5 py-3.5 bg-surface hover:bg-surface-muted transition-colors"
                    >
                      <div className="text-2xl font-black w-12 text-center text-dark">
                        {a.overallScore}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted">
                          {new Date(a.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
                        </p>
                      </div>
                      {a.id === latestAnalysis?.id && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20 shrink-0">
                          atual
                        </span>
                      )}
                      <Icon name="ChevronRight" size={16} strokeWidth={2} className="text-muted shrink-0" />
                    </Link>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
