'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';
import { PublicJobCard, ConversionCard } from '@/components/vagas/PublicJobCard';
import { useAuth } from '@/hooks/useAuth';
import { searchJobs } from '@/lib/api';
import type { JobSearchResponse, JobSearchResult, JobSearchRemotePreference } from '@/lib/types';

// ── Constants ─────────────────────────────────────────────────────────────────

const SENIORITY_OPTIONS = ['Qualquer', 'Estágio', 'Júnior', 'Pleno', 'Sênior', 'Liderança'];
const REMOTE_OPTIONS: { label: string; value: JobSearchRemotePreference }[] = [
  { label: 'Qualquer',   value: 'any' },
  { label: 'Remoto',     value: 'remote' },
  { label: 'Híbrido',    value: 'hybrid' },
  { label: 'Presencial', value: 'onsite' },
];


const PAGE_SIZE  = 6;
const RL_MAX     = 3;
const CONV_AFTER = 3;

// ── Gate modal ────────────────────────────────────────────────────────────────

function SearchGateModal({ query, onClose }: { query: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      <div
        className="relative bg-surface rounded-3xl p-8 max-w-md w-full text-center shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div aria-hidden className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-accent/15 blur-3xl pointer-events-none" />
        <div aria-hidden className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-purple-400/10 blur-3xl pointer-events-none" />

        <div
          className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-5 relative"
          style={{ background: 'linear-gradient(135deg, rgba(107,79,255,0.15), rgba(168,85,247,0.1))' }}
        >
          <svg className="w-8 h-8 text-accent" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
          </svg>
        </div>

        <h2 className="text-2xl font-black text-dark mb-2">
          Crie uma conta para continuar buscando
        </h2>
        <p className="text-sm text-muted mb-6 max-w-xs mx-auto">
          Você já usou suas {RL_MAX} buscas gratuitas. Com a conta, você continua pesquisando e vê seu score ATS real para vagas de{' '}
          <strong className="text-dark">{query || 'sua área'}</strong>.
        </p>

        <ul className="text-left space-y-2 mb-7 max-w-xs mx-auto">
          {[
            'Buscas ilimitadas de vagas',
            'Score ATS real com seu currículo',
            'Reescrita do CV com IA',
            'Histórico de análises e evolução',
          ].map((b) => (
            <li key={b} className="flex items-start gap-2 text-sm font-medium text-dark">
              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[10px] font-black text-accent">
                ✓
              </span>
              <span>{b}</span>
            </li>
          ))}
        </ul>

        <a
          href="/login?tab=register"
          className="flex items-center justify-center gap-2 w-full px-6 py-3.5 rounded-xl text-white font-bold text-base transition-all duration-150 hover:opacity-90 hover:-translate-y-px mb-3"
          style={{ background: 'var(--gradient-cta)', boxShadow: '0 4px 20px rgba(107,79,255,0.4)' }}
        >
          Criar conta grátis
        </a>
        <a href="/login" className="block text-sm font-semibold text-muted hover:text-dark transition-colors">
          Já tenho conta → Entrar
        </a>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-dark hover:bg-surface-muted transition-colors text-lg"
        >
          ×
        </button>
      </div>
    </div>
  );
}

// ── Sticky bottom CTA (mobile) ────────────────────────────────────────────────

function StickyBottomCta({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 p-3 safe-bottom"
      style={{ background: 'linear-gradient(to top, var(--color-bg) 60%, transparent)' }}
    >
      <a
        href="/login?tab=register"
        className="flex items-center justify-center gap-2 w-full px-5 py-3.5 rounded-2xl text-white font-bold text-sm transition-all"
        style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)', boxShadow: '0 4px 16px rgba(107,79,255,0.4)' }}
      >
        Criar conta grátis — ver score por vaga
      </a>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface VagasPageClientProps {
  initialJobs?: JobSearchResult[];
}

export function VagasPageClient({ initialJobs = [] }: VagasPageClientProps) {
  const { user, isReady } = useAuth();
  const router = useRouter();

  const [title, setTitle]         = useState('');
  const [location, setLocation]   = useState('');
  const [seniority, setSeniority] = useState('Qualquer');
  const [remote, setRemote]       = useState<JobSearchRemotePreference>('any');
  // empty = all sources selected
  const [selectedSources, setSelectedSources] = useState<string[]>([]);

  const [results, setResults]   = useState<JobSearchResult[]>([]);
  const [isDemo, setIsDemo]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const [searched, setSearched] = useState(false);
  const [page, setPage]         = useState(1);

  const [sortBy, setSortBy]             = useState<'match' | 'date'>('match');
  const [searchesUsed, setSearchesUsed] = useState(0);
  const [showGate, setShowGate]         = useState(false);

  const [bannerDismissed, setBannerDismissed] = useState(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem('cvstriker:vagas-banner-dismissed') === '1';
  });

  const resultsRef = useRef<HTMLDivElement>(null);
  const [lastQuery, setLastQuery] = useState('');

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!title.trim()) return;

    setLastQuery(title.trim());
    setLoading(true);
    setSearched(false);
    setPage(1);
    setSelectedSources([]);
    setSortBy('match');

    const requestBody = {
      targetTitle: title.trim(),
      seniority: seniority === 'Qualquer' ? '' : seniority,
      skills: [] as string[],
      preferredLocations: location.trim() ? [location.trim()] : [] as string[],
      remotePreference: remote,
      languages: [] as string[],
      limit: 30,
    };

    try {
      let data: JobSearchResponse;

      if (user) {
        // Autenticado: chama o backend diretamente com token real
        data = await searchJobs(requestBody);
        setIsDemo(false);
      } else {
        // Visitante: usa proxy com rate limit e fallback demo
        const res = await fetch('/api/jobs/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        });

        const used = parseInt(res.headers.get('X-RateLimit-Used') ?? '0', 10);
        setSearchesUsed(used);

        if (res.status === 429) {
          setShowGate(true);
          setLoading(false);
          return;
        }

        if (!res.ok) throw new Error('Erro na busca');
        data = await res.json();
        setIsDemo(data.sourcesUsed?.[0] === 'Demo' || data.jobs[0]?.scoringMode === 'demo');
      }

      setResults(data.jobs);
      setSearched(true);

      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch {
      setSearched(true);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const dismissBanner = () => {
    setBannerDismissed(true);
    sessionStorage.setItem('cvstriker:vagas-banner-dismissed', '1');
  };

  const goToDashboard = () => router.push('/dashboard/vagas');

  // Fontes presentes nos resultados reais (para chips dinâmicos pós-busca)
  const availableSources = Array.from(new Set(results.map((j) => j.source))).sort();

  // Filtro client-side em cascata: senioridade → localização → fontes → sort
  const filteredResults = results
    .filter((j) =>
      seniority === 'Qualquer' ||
      !j.seniority ||
      j.seniority.toLowerCase().includes(seniority.toLowerCase()),
    )
    .filter((j) =>
      !location.trim() ||
      j.location?.toLowerCase().includes(location.trim().toLowerCase()),
    )
    .filter((j) =>
      selectedSources.length === 0 || selectedSources.includes(j.source),
    )
    .sort((a, b) => {
      if (sortBy === 'match') return b.matchScore - a.matchScore;
      const aDate = a.postedAt ? new Date(a.postedAt).getTime() : 0;
      const bDate = b.postedAt ? new Date(b.postedAt).getTime() : 0;
      return bDate !== aDate ? bDate - aDate : b.matchScore - a.matchScore;
    });

  const totalPages = Math.ceil(filteredResults.length / PAGE_SIZE);
  const paginated  = filteredResults.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const cardsWithCta: (JobSearchResult | 'conversion')[] = paginated.flatMap((j, i) => {
    const out: (JobSearchResult | 'conversion')[] = [j];
    if (i === CONV_AFTER - 1 && page === 1 && isReady && !user) {
      out.push('conversion');
    }
    return out;
  });

  const showStickyBottom = searched && isReady && !user;
  const isNearLimit      = searchesUsed >= RL_MAX - 1 && !user;

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      <Navbar />

      {showGate && (
        <SearchGateModal query={lastQuery} onClose={() => setShowGate(false)} />
      )}

      <StickyBottomCta show={showStickyBottom} />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 pt-28 pb-28 md:pb-20">

        {/* Conversion banner — dentro do flow, abaixo do offset da navbar */}
        {isReady && !user && !bannerDismissed && (
          <div className="flex items-center gap-3 mb-8 rounded-2xl px-4 py-3 text-sm font-semibold text-white"
            style={{ background: 'var(--gradient-cta)' }}
          >
            <span className="flex-1 leading-snug">
              Crie uma conta grátis para ver seu score de compatibilidade com cada vaga.{' '}
              <Link href="/login?tab=register" className="underline underline-offset-2 hover:opacity-80 transition-opacity whitespace-nowrap">
                Começar agora →
              </Link>
            </span>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Fechar banner"
              className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
            >
              ✕
            </button>
          </div>
        )}

        {/* ── Hero ── */}
        <div className="text-center mb-10">
          <h1 className="jobs-hero-title text-4xl md:text-5xl font-black text-dark leading-[0.95] tracking-[-0.04em] mb-4">
            {['Encontre', 'vagas', 'compatíveis'].map((word, index) => (
              <span
                key={word}
                className={`jobs-title-word mr-[0.18em] inline-block ${word === 'compatíveis' ? 'jobs-title-highlight relative text-accent' : ''}`}
                style={{ animationDelay: `${index * 90}ms` }}
              >
                {word}
              </span>
            ))}
            <span className="block">
              {['com', 'seu', 'perfil'].map((word, index) => (
                <span
                  key={word}
                  className="jobs-title-word mr-[0.18em] inline-block"
                  style={{ animationDelay: `${(index + 3) * 90}ms` }}
                >
                  {word}
                </span>
              ))}
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted max-w-2xl mx-auto leading-relaxed">
            Pesquise por cargo, senioridade e regime em fontes como LinkedIn, Gupy e Vagas.com.
            Ao criar sua conta, você compara cada vaga com o seu currículo e entende onde vale aplicar primeiro.
          </p>

        </div>

        {/* ── Search form ── */}
        <form
          onSubmit={handleSearch}
          className="bg-surface border border-border rounded-2xl p-5 md:p-6 mb-8 shadow-sm"
        >
          {/* Cargo + Localização */}
          <div className="mb-5 grid grid-cols-1 gap-3 items-end sm:grid-cols-[minmax(0,1fr)_minmax(220px,260px)_auto]">
            <div>
              <label htmlFor="job-title" className="block text-xs font-semibold text-dark/60 uppercase tracking-wide mb-1.5">
                Cargo
              </label>
              <input
                id="job-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSearch(); } }}
                placeholder="Ex: Desenvolvedor React, Product Manager..."
                className="w-full border border-border rounded-xl px-4 py-2.5 text-sm text-dark placeholder:text-muted/50 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors bg-bg"
              />
            </div>
            <div>
              <label htmlFor="job-location" className="block text-xs font-semibold text-dark/60 uppercase tracking-wide mb-1.5">
                Localização
              </label>
              <input
                id="job-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSearch(); } }}
                placeholder="São Paulo, SP ou remoto"
                className="w-full border border-border rounded-xl px-4 py-2.5 text-sm text-dark placeholder:text-muted/50 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors bg-bg"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !title.trim()}
              className="shrink-0 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all duration-150 hover:opacity-90 hover:-translate-y-px disabled:opacity-50 disabled:cursor-not-allowed disabled:translate-y-0"
              style={{ background: 'var(--gradient-cta)' }}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Buscando
                </span>
              ) : 'Buscar'}
            </button>
          </div>

          {/* Senioridade + Regime */}
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <fieldset className="flex-1 border-0 p-0 m-0 min-w-0">
              <legend className="text-xs font-semibold text-dark/60 uppercase tracking-wide mb-1.5">Senioridade</legend>
              <div className="flex flex-wrap gap-1.5">
                {SENIORITY_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSeniority(s)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
                      seniority === s
                        ? 'bg-accent text-white border-accent'
                        : 'border-border text-muted hover:border-accent/50 hover:text-dark'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="border-0 p-0 m-0">
              <legend className="text-xs font-semibold text-dark/60 uppercase tracking-wide mb-1.5">Regime</legend>
              <div className="flex flex-wrap gap-1.5">
                {REMOTE_OPTIONS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setRemote(r.value)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
                      remote === r.value
                        ? 'bg-accent text-white border-accent'
                        : 'border-border text-muted hover:border-accent/50 hover:text-dark'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          {/* Near-limit nudge */}
          {isNearLimit && (
            <div className="mt-4 flex items-center gap-2 bg-surface-muted border border-border rounded-xl px-4 py-2.5">
              <p className="text-xs text-muted flex-1">
                <a href="/login" className="font-semibold text-accent hover:underline">Faça login</a>
                {' '}para continuar buscando sem limite.
              </p>
            </div>
          )}

          {/* Logged-in shortcut */}
          {isReady && user && (
            <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
              <p className="text-xs text-muted">Você está logado. Busca personalizada disponível.</p>
              <button
                type="button"
                onClick={goToDashboard}
                className="text-xs font-bold text-accent hover:text-accent/80 transition-colors"
              >
                Abrir no dashboard →
              </button>
            </div>
          )}
        </form>

        {/* ── Loading ── */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-10 h-10 rounded-full border-4 border-accent/20 border-t-accent animate-spin" />
            <p className="text-sm text-muted font-medium">Buscando vagas...</p>
          </div>
        )}

        {/* ── Sem resultados (backend não retornou nada) ── */}
        {searched && !loading && results.length === 0 && (
          <div className="text-center py-20">
            <p className="text-4xl mb-4">🔍</p>
            <p className="font-bold text-dark mb-1">Nenhuma vaga encontrada</p>
            <p className="text-sm text-muted mb-6">Tente um cargo mais genérico ou remova filtros.</p>
            {isReady && !user && (
              <a
                href="/login?tab=register"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-bold text-sm"
                style={{ background: 'var(--gradient-cta)' }}
              >
                ✨ Criar conta — acesso completo
              </a>
            )}
          </div>
        )}

        {/* ── Resultados da busca ── */}
        {searched && !loading && results.length > 0 && (
          <section ref={resultsRef} aria-label="Resultados da busca">
            {/* Source tabs + sort */}
            {availableSources.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 mb-4 pb-3 border-b border-border">
                {/* Tab Todas */}
                <button
                  type="button"
                  onClick={() => { setSelectedSources([]); setPage(1); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    selectedSources.length === 0
                      ? 'bg-accent text-white'
                      : 'text-muted hover:text-dark hover:bg-surface-muted'
                  }`}
                >
                  Todas
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                    selectedSources.length === 0 ? 'bg-white/20' : 'bg-border'
                  }`}>
                    {results.length}
                  </span>
                </button>

                {/* Tab por fonte */}
                {availableSources.map((src) => {
                  const count = results.filter(j => j.source === src).length;
                  const active = selectedSources.length === 1 && selectedSources.includes(src);
                  return (
                    <button
                      key={src}
                      type="button"
                      onClick={() => { setSelectedSources([src]); setPage(1); }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                        active ? 'bg-accent text-white' : 'text-muted hover:text-dark hover:bg-surface-muted'
                      }`}
                    >
                      {src}
                      <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                        active ? 'bg-white/20' : 'bg-border'
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}

                {/* Sort control */}
                <div className="ml-auto flex items-center gap-0.5 border border-border rounded-lg p-0.5 bg-surface">
                  {(['match', 'date'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSortBy(v)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                        sortBy === v ? 'bg-accent text-white shadow-sm' : 'text-muted hover:text-dark'
                      }`}
                    >
                      {v === 'match' ? 'Maior match' : 'Mais recentes'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Nenhuma vaga para a fonte selecionada */}
            {filteredResults.length === 0 && selectedSources.length > 0 && (
              <div className="text-center py-10">
                <p className="font-bold text-dark mb-1">Nenhuma vaga para {selectedSources.join(', ')}</p>
                <p className="text-sm text-muted mb-4">Selecione outra fonte ou limpe o filtro.</p>
                <button
                  type="button"
                  onClick={() => { setSelectedSources([]); setPage(1); }}
                  className="text-sm font-semibold text-accent hover:text-accent/80 transition-colors"
                >
                  Ver todas as fontes →
                </button>
              </div>
            )}

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-dark">
                  {filteredResults.length} {filteredResults.length === 1 ? 'vaga encontrada' : 'vagas encontradas'}
                  {results.length !== filteredResults.length && (
                    <span className="text-muted font-normal"> (de {results.length} total)</span>
                  )}
                </h2>
                {isDemo && (
                  <span
                    className="text-[11px] font-semibold bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full"
                    title="Resultados de exemplo. Crie sua conta para buscas com vagas ao vivo."
                  >
                    Demo
                  </span>
                )}
              </div>
              {isReady && !user && (
                <a
                  href="/login"
                  className="text-xs font-semibold text-accent hover:text-accent/80 transition-colors hidden sm:block"
                >
                  Entrar para buscar mais →
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cardsWithCta.map((item, idx) =>
                item === 'conversion' ? (
                  <ConversionCard
                    key="conv"
                    query={lastQuery}
                  />
                ) : (
                  <PublicJobCard
                    key={`${item.url}-${idx}`}
                    job={item}
                    isAuthenticated={!!user}
                    onAnalyze={() => {
                      if (item.description || item.descriptionSnippet) {
                        sessionStorage.setItem(
                          'cvstriker:pending_job_description',
                          item.description ?? item.descriptionSnippet,
                        );
                      }
                      window.location.href = '/login?redirect=/dashboard/analisar';
                    }}
                  />
                ),
              )}
            </div>

            {/* Paginação */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <button
                  type="button"
                  onClick={() => { setPage((p) => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  disabled={page === 1}
                  className="px-4 py-2 text-sm font-semibold rounded-xl border border-border text-muted hover:text-dark hover:bg-surface-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  ← Anterior
                </button>
                <span className="text-sm text-muted font-medium px-2">{page} / {totalPages}</span>
                <button
                  type="button"
                  onClick={() => { setPage((p) => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  disabled={page === totalPages}
                  className="px-4 py-2 text-sm font-semibold rounded-xl border border-border text-muted hover:text-dark hover:bg-surface-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Próxima →
                </button>
              </div>
            )}

            {/* Bottom CTA (não-logado) */}
            {isReady && !user && (
              <div className="mt-12 text-center bg-surface border-2 border-accent/20 rounded-2xl p-8 relative overflow-hidden">
                <div aria-hidden className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-accent/10 blur-2xl pointer-events-none" />
                <p className="text-xl font-black text-dark mb-2 relative">
                  Seu currículo passa no filtro ATS dessas vagas?
                </p>
                <p className="text-sm text-muted max-w-sm mx-auto mb-6 relative">
                  75% dos currículos são eliminados por filtros automáticos antes de um recrutador ler. Descubra onde você está em 90 segundos.
                </p>
                <a
                  href="/login?tab=register"
                  className="relative inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-bold text-sm transition-all duration-150 hover:opacity-90 hover:-translate-y-px"
                  style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)', boxShadow: '0 4px 16px rgba(107,79,255,0.35)' }}
                >
                  ✨ Analisar meu currículo grátis
                </a>
              </div>
            )}
          </section>
        )}

        {/* ── Idle — vagas em destaque (visível para crawlers via SSR) ── */}
        {!searched && !loading && (
          <div>
            <div className="text-center py-8">
              <p className="text-5xl mb-4">💼</p>
              <p className="font-semibold text-dark mb-1">Digite um cargo para começar</p>
              <p className="text-sm text-muted mb-8">
                Ex: &ldquo;Desenvolvedor React&rdquo;, &ldquo;Analista de Dados&rdquo;, &ldquo;Product Manager&rdquo;
              </p>

            </div>

            {/* Vagas em destaque — SSR-visible para crawlers */}
            {initialJobs.length > 0 && (
              <section aria-label="Vagas em destaque">
                <div className="flex items-center gap-3 mb-5">
                  <h2 className="text-base font-bold text-dark">Vagas em destaque</h2>
                  <span className="text-xs font-semibold text-muted bg-surface-muted px-2.5 py-1 rounded-full">
                    Exemplos de vagas disponíveis
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {initialJobs.map((job, idx) => (
                    <PublicJobCard
                      key={`initial-${job.url}-${idx}`}
                      job={job}
                      isAuthenticated={!!user}
                      onAnalyze={() => {
                        if (job.description || job.descriptionSnippet) {
                          sessionStorage.setItem(
                            'cvstriker:pending_job_description',
                            job.description ?? job.descriptionSnippet,
                          );
                        }
                        window.location.href = '/login?redirect=/dashboard/analisar';
                      }}
                    />
                  ))}
                </div>

                <p className="text-center text-xs text-muted/60 mt-6">
                  Busque por cargo acima para ver vagas personalizadas em tempo real
                </p>
              </section>
            )}
          </div>
        )}
      </main>

      <Footer />

      <style jsx>{`
        .jobs-title-word {
          opacity: 0;
          transform: translateY(18px) rotateX(10deg);
          transform-origin: 50% 100%;
          animation: jobs-word-in 0.62s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .jobs-title-highlight::after {
          content: '';
          position: absolute;
          left: -0.04em;
          right: -0.04em;
          bottom: 0.06em;
          z-index: -1;
          height: 0.28em;
          border-radius: 999px;
          background: linear-gradient(90deg, rgba(166, 230, 0, 0.9), rgba(166, 230, 0, 0.46));
          transform: scaleX(0);
          transform-origin: left center;
          animation: jobs-highlight-swipe 0.78s cubic-bezier(0.16, 1, 0.3, 1) 0.48s forwards;
        }

        @keyframes jobs-word-in {
          to {
            opacity: 1;
            transform: translateY(0) rotateX(0deg);
          }
        }

        @keyframes jobs-highlight-swipe {
          to {
            transform: scaleX(1);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .jobs-title-word,
          .jobs-title-highlight::after {
            animation: none;
            opacity: 1;
            transform: none;
          }
        }
      `}</style>
    </div>
  );
}
