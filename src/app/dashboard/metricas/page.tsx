'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { GradientText } from '@/components/shared/GradientText';
import { getMyMatchHistory } from '@/lib/api';
import { getSafeErrorMessage } from '@/lib/error-messages';
import { MatchRecord } from '@/lib/types';

function scoreBadge(s: number) {
  return s >= 80
    ? 'bg-success/10 text-success border border-success/20'
    : s >= 60
    ? 'bg-warning/10 text-warning border border-warning/20'
    : 'bg-danger/10 text-danger border border-danger/20';
}

export default function MetricasPage() {
  const [history, setHistory] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMyMatchHistory()
      .then(setHistory)
      .catch((err) => setError(getSafeErrorMessage(err, 'Não foi possível carregar as métricas.')))
      .finally(() => setLoading(false));
  }, []);

  const total = history.length;
  const avgScore = total
    ? Math.round(history.reduce((s, m) => s + m.overallScore, 0) / total)
    : null;
  const avgAts = total
    ? Math.round(history.reduce((s, m) => s + m.atsScore, 0) / total)
    : null;
  const best = total ? history.reduce((b, m) => m.overallScore > b.overallScore ? m : b) : null;
  const staleCount = history.filter((m) => m.status === 'STALE').length;
  const highMatches = history.filter((m) => m.overallScore >= 80).length;

  // Score distribution
  const dist = [
    { label: 'Knockout (≥ 80)', count: history.filter((m) => m.overallScore >= 80).length, color: 'bg-success' },
    { label: 'Bom (60–79)', count: history.filter((m) => m.overallScore >= 60 && m.overallScore < 80).length, color: 'bg-warning' },
    { label: 'Baixo (< 60)', count: history.filter((m) => m.overallScore < 60).length, color: 'bg-danger' },
  ];

  // Last 10 scores for trend
  const trend = [...history]
    .sort((a, b) => new Date(a.analyzedAt).getTime() - new Date(b.analyzedAt).getTime())
    .slice(-10);

  if (loading) {
    return <LoadingSpinner message="Carregando métricas..." />;
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <ScrollReveal>
        <div>
          <h1 className="text-3xl font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
            <GradientText>Minhas Métricas</GradientText>
          </h1>
          <p className="text-muted mt-1">Acompanhe sua evolução ao longo das análises.</p>
        </div>
      </ScrollReveal>

      {error && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 text-danger text-sm font-semibold">
          {error}
        </div>
      )}

      {!error && total === 0 && (
        <Card hoverable={false} className="text-center py-12">
          <p className="text-4xl mb-3">📊</p>
          <p className="font-medium text-muted mb-1">Nenhuma análise ainda</p>
          <p className="text-sm text-muted mb-4">Analise vagas para ver suas métricas aqui.</p>
          <Link href="/dashboard/analisar">
            <Button variant="primary" size="md">Analisar minha primeira vaga</Button>
          </Link>
        </Card>
      )}

      {total > 0 && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Vagas analisadas', value: total, icon: '🎯', color: 'var(--color-accent)' },
              { label: 'Score médio', value: avgScore ?? '—', icon: '📊', color: 'var(--color-success)' },
              { label: 'Score ATS médio', value: avgAts ?? '—', icon: '⚡', color: 'var(--color-accent)' },
              { label: 'Alto match (≥80)', value: highMatches, icon: '🏆', color: 'var(--color-warning)' },
            ].map((kpi) => (
              <ScrollReveal key={kpi.label}>
                <Card hoverable={false}>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                      style={{ background: `color-mix(in srgb, ${kpi.color} 12%, transparent)` }}
                    >
                      {kpi.icon}
                    </div>
                    <div>
                      <p className="text-xl font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)', color: kpi.color }}>
                        {kpi.value}
                      </p>
                      <p className="text-xs text-muted">{kpi.label}</p>
                    </div>
                  </div>
                </Card>
              </ScrollReveal>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Score distribution */}
            <ScrollReveal delay={100}>
              <Card hoverable={false}>
                <h2 className="font-bold text-dark mb-4" style={{ fontFamily: 'var(--font-family-display)' }}>
                  Distribuição de Scores
                </h2>
                <div className="space-y-4">
                  {dist.map((d) => (
                    <div key={d.label}>
                      <div className="flex justify-between text-sm mb-1.5">
                        <span className="text-muted">{d.label}</span>
                        <span className="font-bold text-dark">{d.count} vaga{d.count !== 1 ? 's' : ''}</span>
                      </div>
                      <div className="h-2 bg-border rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${d.color}`}
                          style={{ width: total > 0 ? `${(d.count / total) * 100}%` : '0%' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </ScrollReveal>

            {/* Best match */}
            <ScrollReveal delay={150}>
              <Card hoverable={false}>
                <h2 className="font-bold text-dark mb-4" style={{ fontFamily: 'var(--font-family-display)' }}>
                  Melhor Compatibilidade
                </h2>
                {best && (
                  <Link
                    href={`/dashboard/historico/${best.matchId}`}
                    className="block p-4 bg-success/5 border border-success/20 rounded-2xl hover:bg-success/10 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-dark truncate" style={{ fontFamily: 'var(--font-family-display)' }}>
                          {best.jobTitle || 'Vaga sem título'}
                        </p>
                        {best.companyName && <p className="text-sm text-muted">{best.companyName}</p>}
                        <p className="text-xs text-muted mt-1" suppressHydrationWarning>
                          {new Date(best.analyzedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </p>
                      </div>
                      <span className={`text-lg font-bold px-3 py-1 rounded-xl shrink-0 ${scoreBadge(best.overallScore)}`}>
                        {best.overallScore}
                      </span>
                    </div>
                  </Link>
                )}
                {staleCount > 0 && (
                  <p className="text-xs text-warning mt-3">
                    ⚠️ {staleCount} {staleCount === 1 ? 'análise desatualizada' : 'análises desatualizadas'}
                  </p>
                )}
              </Card>
            </ScrollReveal>
          </div>

          {/* Score trend */}
          {trend.length >= 2 && (
            <ScrollReveal delay={200}>
              <Card hoverable={false}>
                <h2 className="font-bold text-dark mb-5" style={{ fontFamily: 'var(--font-family-display)' }}>
                  Evolução dos Scores (últimas {trend.length} análises)
                </h2>
                <div className="space-y-2">
                  {trend.map((m, i) => (
                    <Link
                      key={m.matchId}
                      href={`/dashboard/historico/${m.matchId}`}
                      className="flex items-center gap-3 group"
                    >
                      <span className="text-xs text-muted w-4 shrink-0">{i + 1}</span>
                      <div className="flex-1 h-7 bg-border rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                          style={{
                            width: `${m.overallScore}%`,
                            background: m.overallScore >= 80
                              ? 'var(--color-success)'
                              : m.overallScore >= 60
                              ? 'var(--color-warning)'
                              : 'var(--color-danger)',
                          }}
                        >
                          <span className="text-white text-xs font-bold">{m.overallScore}</span>
                        </div>
                      </div>
                      <span className="text-xs text-muted w-24 truncate group-hover:text-dark transition-colors">
                        {m.jobTitle || 'Sem título'}
                      </span>
                    </Link>
                  ))}
                </div>
              </Card>
            </ScrollReveal>
          )}
        </>
      )}
    </div>
  );
}
