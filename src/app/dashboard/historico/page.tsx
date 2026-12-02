'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Icon } from '@/components/shared/Icon';
import { getMyMatchHistory, getMyResumes } from '@/lib/api';
import { getSafeErrorMessage } from '@/lib/error-messages';
import { MatchRecord, ResumeListItem } from '@/lib/types';
import { useKanban } from '@/hooks/useKanban';

type SortKey = 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc';
type ViewTab = 'todas' | 'arquivados';

const sortOptions: { value: SortKey; label: string }[] = [
  { value: 'date-desc',  label: 'Mais recente' },
  { value: 'date-asc',   label: 'Mais antigo' },
  { value: 'score-desc', label: 'Maior nota' },
  { value: 'score-asc',  label: 'Menor nota' },
];

function sortList(list: MatchRecord[], key: SortKey): MatchRecord[] {
  return [...list].sort((a, b) => {
    switch (key) {
      case 'date-desc':  return new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime();
      case 'date-asc':   return new Date(a.analyzedAt).getTime() - new Date(b.analyzedAt).getTime();
      case 'score-desc': return b.overallScore - a.overallScore;
      case 'score-asc':  return a.overallScore - b.overallScore;
    }
  });
}

function scoreClass(s: number) {
  return s >= 80
    ? 'bg-success/10 text-success'
    : s >= 60
    ? 'bg-warning/10 text-warning'
    : 'bg-danger/10 text-danger';
}

export default function HistoricoPage() {
  const [allMatches, setAllMatches] = useState<MatchRecord[]>([]);
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('date-desc');
  const [sortPillAnimated, setSortPillAnimated] = useState(false);
  const [resumeFilter, setResumeFilter] = useState<string>('all');
  const [cvOpen, setCvOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ViewTab>('todas');
  const [tabPillAnimated, setTabPillAnimated] = useState(false);
  const [translatedMatches, setTranslatedMatches] = useState<Record<string, 'EN' | 'ES'>>({});
  const cvDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([getMyMatchHistory(), getMyResumes().catch(() => [])])
      .then(([matches, cvs]) => {
        setAllMatches(matches);
        setResumes(cvs as ResumeListItem[]);
        // Check which matches have stored translations
        const map: Record<string, 'EN' | 'ES'> = {};
        for (const m of matches) {
          const stored = window.localStorage.getItem(`cvstriker:translation:${m.matchId}`);
          if (stored === 'EN' || stored === 'ES') map[m.matchId] = stored;
        }
        setTranslatedMatches(map);
      })
      .catch((err) => setError(getSafeErrorMessage(err, 'Não foi possível carregar o histórico.')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!cvOpen) return;
    const handler = (e: MouseEvent) => {
      if (cvDropdownRef.current && !cvDropdownRef.current.contains(e.target as Node)) {
        setCvOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [cvOpen]);

  const { getCard, getArchivedCards, archiveCard, unarchiveCard, deleteCard } = useKanban(allMatches);

  const activeMatches = allMatches.filter((m) => !getCard(m.matchId).archived);
  const archivedMatches = getArchivedCards();

  // Stats calculadas sobre matches ativos, ordenados por data
  const sortedActive = [...activeMatches].sort(
    (a, b) => new Date(a.analyzedAt).getTime() - new Date(b.analyzedAt).getTime(),
  );
  const statsAvg = activeMatches.length > 0
    ? Math.round(activeMatches.reduce((s, m) => s + m.overallScore, 0) / activeMatches.length)
    : null;
  const statsBest = activeMatches.length > 0
    ? Math.max(...activeMatches.map((m) => m.overallScore))
    : null;
  const firstScore = sortedActive[0]?.overallScore ?? null;
  const lastScore = sortedActive[sortedActive.length - 1]?.overallScore ?? null;
  const statsImprovement = sortedActive.length >= 2 && firstScore !== null && lastScore !== null
    ? lastScore - firstScore
    : null;

  const visibleMatches = activeTab === 'todas' ? activeMatches : archivedMatches;

  const hasNullResumeId = visibleMatches.some((m) => m.resumeId === null);
  const resumesInView = resumes.filter((r) => visibleMatches.some((m) => m.resumeId === r.id));
  const showResumeDropdown = resumesInView.length > 0 || hasNullResumeId;

  const resumeOptions = [
    { value: 'all', label: 'Todos' },
    ...resumesInView.map((r) => ({ value: r.id, label: r.name || 'Sem nome' })),
    ...(hasNullResumeId ? [{ value: '__null__', label: 'Outros' }] : []),
  ];

  const selectedResumeName = resumeOptions.find((o) => o.value === resumeFilter)?.label ?? 'Todos';

  function applyFilters(list: MatchRecord[]): MatchRecord[] {
    let filtered = list;
    if (resumeFilter === '__null__') filtered = list.filter((m) => m.resumeId === null);
    else if (resumeFilter !== 'all') filtered = list.filter((m) => m.resumeId === resumeFilter);
    return sortList(filtered, sortKey);
  }

  const filtered = applyFilters(visibleMatches);

  const handleTabChange = (tab: ViewTab) => {
    setActiveTab(tab);
    setTabPillAnimated(true);
    setResumeFilter('all');
  };

  const tabLabels: Record<ViewTab, string> = {
    todas: 'Todas as análises',
    arquivados: 'Arquivados',
  };
  const tabList: ViewTab[] = ['todas', 'arquivados'];
  const activeTabIndex = tabList.indexOf(activeTab);

  const Tabs = (
    <div className="flex items-center gap-1 bg-surface-muted rounded-xl p-1">
      <div className="relative grid grid-cols-2 min-w-max">
        <div style={{
          position: 'absolute', top: 0, bottom: 0, left: 0,
          width: '50%',
          background: 'var(--color-surface)',
          borderRadius: 8,
          boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
          transform: `translateX(${activeTabIndex * 100}%)`,
          transition: tabPillAnimated ? 'transform 260ms cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
          pointerEvents: 'none',
        }} />
        {tabList.map((tab) => (
          <button
            key={tab}
            onClick={() => handleTabChange(tab)}
            className={`relative z-10 flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === tab ? 'text-dark' : 'text-muted hover:text-dark'
            }`}
          >
            {tab === 'arquivados' && <Icon name="Archive" size={12} strokeWidth={2.5} />}
            {tabLabels[tab]}
          </button>
        ))}
      </div>
    </div>
  );

  const FilterBar = !loading && visibleMatches.length > 0 ? (
    <div className="flex items-center gap-1 bg-surface-muted rounded-xl p-1 w-full sm:w-auto">
      <div className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden flex-1 min-w-0">
        <div className="relative grid grid-cols-4 min-w-max">
          <div style={{
            position: 'absolute', top: 0, bottom: 0, left: 0,
            width: '25%',
            background: 'var(--color-surface)',
            borderRadius: 8,
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
            transform: `translateX(${sortOptions.findIndex(o => o.value === sortKey) * 100}%)`,
            transition: sortPillAnimated ? 'transform 260ms cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
            pointerEvents: 'none',
          }} />
          {sortOptions.map((o) => (
            <button
              key={o.value}
              onClick={() => { setSortKey(o.value); setSortPillAnimated(true); }}
              className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap text-center ${
                sortKey === o.value ? 'text-dark' : 'text-muted hover:text-dark'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {showResumeDropdown && (
        <>
          <div className="w-px h-4 bg-border mx-1 shrink-0" />
          <div className="relative z-20 w-32 shrink-0" ref={cvDropdownRef}>
            <button
              onClick={() => setCvOpen((v) => !v)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg w-full border border-transparent hover:border-border hover:bg-surface transition-colors duration-200"
            >
              <span className="text-xs font-semibold text-muted whitespace-nowrap">CV:</span>
              <span className="text-xs font-semibold text-dark truncate flex-1 min-w-0 text-left">{selectedResumeName}</span>
              <svg
                className="w-2.5 h-2.5 text-muted shrink-0 transition-transform duration-200"
                style={{ transform: cvOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <div
              className="absolute right-0 top-[calc(100%+4px)] rounded-xl border border-border bg-surface py-1.5 min-w-[160px] z-50"
              style={{
                boxShadow: '0 8px 32px rgba(107,79,255,0.12), 0 2px 8px rgba(0,0,0,0.07)',
                opacity: cvOpen ? 1 : 0,
                transform: cvOpen ? 'translateY(0) scale(1)' : 'translateY(-6px) scale(0.97)',
                transition: 'opacity 0.18s ease, transform 0.18s ease',
                pointerEvents: cvOpen ? 'auto' : 'none',
              }}
            >
              {resumeOptions.map((o) => (
                <button
                  key={o.value}
                  onClick={() => { setResumeFilter(o.value); setCvOpen(false); }}
                  className={`block w-[calc(100%-8px)] mx-1 text-left px-4 py-2.5 text-sm font-medium transition-colors rounded-lg ${
                    resumeFilter === o.value
                      ? 'text-accent font-semibold'
                      : 'text-muted hover:text-dark hover:bg-surface-muted'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  ) : undefined;

  const subtitle = loading
    ? 'Carregando...'
    : activeTab === 'todas'
    ? `${filtered.length} ${filtered.length === 1 ? 'análise' : 'análises'}`
    : `${filtered.length} ${filtered.length === 1 ? 'vaga arquivada' : 'vagas arquivadas'}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Histórico"
        subtitle={subtitle}
        actions={FilterBar}
      />

      {/* Stats banner */}
      {!loading && activeMatches.length >= 2 && statsAvg !== null && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-dark">
            <span className="text-muted">Score médio</span>
            <span
              className={`font-black tabular-nums ${
                statsAvg >= 80 ? 'text-success' : statsAvg >= 60 ? 'text-warning' : 'text-danger'
              }`}
            >
              {statsAvg}
            </span>
          </div>
          {statsBest !== null && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-dark">
              <span className="text-muted">Melhor resultado</span>
              <span className="font-black tabular-nums text-success">{statsBest}</span>
            </div>
          )}
          {statsImprovement !== null && Math.abs(statsImprovement) >= 3 && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                statsImprovement > 0
                  ? 'border-success/20 bg-success/5 text-success'
                  : 'border-danger/20 bg-danger/5 text-danger'
              }`}
            >
              <Icon
                name={statsImprovement > 0 ? 'TrendingUp' : 'TrendingDown'}
                size={13}
                strokeWidth={2.5}
              />
              {statsImprovement > 0 ? '+' : ''}{statsImprovement} pts desde a primeira análise
            </div>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-3 flex-wrap">
        {Tabs}
      </div>

      {loading && <LoadingSpinner message="Carregando histórico..." />}

      {error && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold text-sm">{error}</div>
      )}

      {/* Empty: todas */}
      {!loading && activeTab === 'todas' && activeMatches.length === 0 && !error && (
        <Card hoverable={false} className="text-center py-14">
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-surface-muted flex items-center justify-center text-muted mb-1">
              <Icon name="History" size={26} strokeWidth={1.5} />
            </div>
            <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
              Nenhuma análise ainda
            </p>
            <p className="text-sm text-muted max-w-xs">
              Analise uma vaga para ver o histórico de compatibilidade com seu currículo.
            </p>
            <Link href="/dashboard/analisar">
              <Button variant="primary" size="md">Analisar uma vaga</Button>
            </Link>
          </div>
        </Card>
      )}

      {/* Empty: arquivados */}
      {!loading && activeTab === 'arquivados' && archivedMatches.length === 0 && !error && (
        <Card hoverable={false} className="text-center py-14">
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-surface-muted flex items-center justify-center text-muted mb-1">
              <Icon name="Archive" size={26} strokeWidth={1.5} />
            </div>
            <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
              Nenhuma vaga arquivada
            </p>
            <p className="text-sm text-muted max-w-xs">
              Use o botão de arquivo em qualquer análise para movê-la para cá.
            </p>
          </div>
        </Card>
      )}

      {/* Empty filter result */}
      {!loading && visibleMatches.length > 0 && filtered.length === 0 && (
        <Card hoverable={false} className="text-center py-10">
          <p className="text-dark/40 text-sm">Nenhuma vaga para este currículo.</p>
        </Card>
      )}

      {/* Cards grid */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((match) => (
            <div
              key={match.matchId}
              className="bg-surface border border-border rounded-2xl flex flex-col shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition-all duration-200 hover:border-border-hover hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(107,79,255,0.12)]"
            >
              <div className="p-4 flex flex-col gap-3 flex-1">
                <div className="min-h-[4rem] flex flex-col justify-start">
                  <p className="font-bold text-dark leading-snug line-clamp-2" style={{ fontFamily: 'var(--font-family-display)' }}>
                    {match.jobTitle || 'Vaga sem título'}
                  </p>
                  <p className="text-xs text-muted mt-0.5 truncate">{match.companyName || 'Empresa não informada'}</p>
                  <p className="text-xs text-muted mt-1" suppressHydrationWarning>
                    {new Date(match.analyzedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {match.overallScore !== undefined && (
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-xl ${scoreClass(match.overallScore)}`}>
                      Match {match.overallScore}
                    </span>
                  )}
                  {match.atsScore !== undefined && match.atsScore > 0 && (
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-xl ${scoreClass(match.atsScore)}`}>
                      ATS {match.atsScore}
                    </span>
                  )}
                  {translatedMatches[match.matchId] && (
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-xl bg-accent/10 text-accent border border-accent/20">
                      🌐 {translatedMatches[match.matchId]}
                    </span>
                  )}
                  {match.cvProfileName ? (
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-xl bg-surface-muted text-muted border border-border flex items-center gap-1">
                      <Icon name="BookOpen" size={11} strokeWidth={2.5} />
                      {match.cvProfileName}
                    </span>
                  ) : match.cvProfileId === null || match.cvProfileId === undefined ? null : (
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-xl bg-surface-muted text-muted border border-border">
                      CV avulso
                    </span>
                  )}
                </div>
              </div>

              <div className="px-4 pb-4 pt-3 flex items-center gap-2 border-t border-border/60">
                <Link href={`/dashboard/historico/${match.matchId}`} className="flex-1">
                  <Button variant="primary" size="sm" className="w-full">Ver análise</Button>
                </Link>
                <Link href={`/dashboard/historico/${match.matchId}/cv-builder`}>
                  <Button variant="secondary" size="sm">PDF</Button>
                </Link>

                {activeTab === 'todas' ? (
                  <button
                    onClick={() => archiveCard(match.matchId)}
                    title="Arquivar"
                    className="flex items-center justify-center w-9 h-9 rounded-lg border border-border text-muted hover:text-dark hover:border-border-hover hover:bg-surface-muted transition-colors shrink-0"
                  >
                    <Icon name="Archive" size={16} strokeWidth={2.5} />
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => unarchiveCard(match.matchId)}
                      title="Restaurar"
                      className="flex items-center justify-center w-9 h-9 rounded-lg border border-border text-muted hover:text-dark hover:border-border-hover hover:bg-surface-muted transition-colors shrink-0"
                    >
                      <Icon name="ArchiveRestore" size={16} strokeWidth={2.5} />
                    </button>
                    <button
                      onClick={() => deleteCard(match.matchId)}
                      title="Excluir"
                      className="flex items-center justify-center w-9 h-9 rounded-lg border border-border text-muted hover:text-danger hover:border-danger/40 hover:bg-danger/5 transition-colors shrink-0"
                    >
                      <Icon name="Trash2" size={16} strokeWidth={2.5} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
