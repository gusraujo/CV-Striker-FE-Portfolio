'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { GradientText } from '@/components/shared/GradientText';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { Icon } from '@/components/shared/Icon';
import { getMatchById, getMatchResume, getMyMatchHistory } from '@/lib/api';
import { MatchRecord, MatchRecordResponse, ResumeVariant } from '@/lib/types';
import { MatchTabs, MatchTabId } from '@/components/dashboard/match/MatchTabs';
import { MatchScoreOverview } from '@/components/dashboard/match/MatchScoreOverview';
import { MatchActions } from '@/components/dashboard/match/MatchActions';
import { MilestoneBanner } from '@/components/dashboard/match/MilestoneBanner';
import { ResumoExecutivoTab } from '@/components/dashboard/match/tabs/ResumoExecutivoTab';
import { CompatibilidadeTab } from '@/components/dashboard/match/tabs/CompatibilidadeTab';
import { ComoMelhorarTab } from '@/components/dashboard/match/tabs/ComoMelhorarTab';

export default function MatchDetailPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const router = useRouter();

  const [record, setRecord] = useState<MatchRecordResponse | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(true);
  const [resume, setResume] = useState<ResumeVariant | null>(null);
  const [activeTab, setActiveTab] = useState<MatchTabId>('resumo');
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>([]);

  useEffect(() => {
    getMatchById(matchId)
      .then(setRecord)
      .catch(() => setRecordError('Não foi possível carregar esta análise. Tente novamente.'))
      .finally(() => setLoadingRecord(false));

    getMatchResume(matchId).then(setResume).catch(() => null);
    getMyMatchHistory().then(setMatchHistory).catch(() => null);
  }, [matchId]);

  if (loadingRecord) return <LoadingSpinner message="Carregando análise..." />;
  if (recordError) {
    return (
      <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold">
        {recordError}
      </div>
    );
  }
  if (!record) return null;

  const result = record.result;

  return (
    <div className="space-y-5">

      {/* Header */}
      <ScrollReveal>
        <div>
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1.5 text-sm font-medium text-muted hover:text-accent transition-colors mb-2 w-fit"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>
            </svg>
            Voltar
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
            <GradientText>{record.jobTitle || 'Vaga'}</GradientText>
          </h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {record.companyName && record.companyName !== 'Não informado' && (
              <span className="text-sm text-dark/60 font-medium">{record.companyName}</span>
            )}
            {record.companyName && record.companyName !== 'Não informado' && (
              <span className="text-dark/25 text-xs">·</span>
            )}
            <span className="text-xs text-dark/40" suppressHydrationWarning>
              {new Date(record.analyzedAt).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })}
            </span>
          </div>
        </div>
      </ScrollReveal>

      {/* Score overview — diagnóstico e scores centralizados aqui */}
      <ScrollReveal delay={60}>
        <MatchScoreOverview result={result} onTabChange={setActiveTab} />
      </ScrollReveal>

      {/* Card de CV da biblioteca usado nesta análise */}
      {record.cvProfileId && (
        <ScrollReveal delay={80}>
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl border border-border bg-surface">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-accent/10">
              <Icon name="BookOpen" size={16} strokeWidth={2} className="text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted font-semibold uppercase tracking-wide">Currículo usado nesta análise</p>
              <p className="text-sm font-bold text-dark truncate">
                {record.cvProfileName ?? 'Currículo da biblioteca'}
              </p>
            </div>
            <Link
              href="/dashboard/biblioteca"
              className="shrink-0 text-xs font-bold text-accent hover:underline flex items-center gap-1"
            >
              Ver biblioteca
              <Icon name="ChevronRight" size={12} strokeWidth={2.5} />
            </Link>
          </div>
        </ScrollReveal>
      )}

      {/* Milestone banner (score record, primeiro 70+, grande salto) */}
      {matchHistory.length > 0 && (
        <MilestoneBanner
          matchId={matchId}
          currentScore={result.overallScore}
          history={matchHistory}
        />
      )}

      {/* Tabs de exploração — sem bloco de ações quebrando o fluxo */}
      <MatchTabs active={activeTab} onChange={setActiveTab} />

      <div className="min-h-[60vh] space-y-4">
        {activeTab === 'resumo' && (
          <>
            <ResumoExecutivoTab result={result} />
            {/* Ações aparecem ao final do resumo, quando o usuário já leu o diagnóstico */}
            <div className="pt-2">
              <p className="text-[11px] font-bold uppercase tracking-widest text-dark/35 mb-3">O que fazer agora</p>
              <MatchActions
                matchId={matchId}
                resume={resume}
                resumeId={record.resumeId}
                jobTitle={record.jobTitle || 'esta vaga'}
              />
            </div>
          </>
        )}
        {activeTab === 'compatibilidade' && <CompatibilidadeTab result={result} />}
        {activeTab === 'melhorar'        && <ComoMelhorarTab    result={result} matchId={matchId} />}
      </div>
    </div>
  );
}
