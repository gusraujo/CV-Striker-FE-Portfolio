'use client';

import { useState } from 'react';
import type { JobSearchResult } from '@/lib/types';
import { CompanyAvatar } from '@/components/shared/CompanyAvatar';
import { getSourceMeta } from '@/lib/job-sources';

// ── Match label ───────────────────────────────────────────────────────────────
function matchLabel(score: number) {
  if (score >= 80) return { text: 'Excelente', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' };
  if (score >= 60) return { text: 'Bom match', cls: 'bg-orange-50 text-orange-600 border border-orange-200' };
  return { text: 'Parcial', cls: 'bg-red-50 text-red-600 border border-red-200' };
}

interface PublicJobCardProps {
  job: JobSearchResult;
  onAnalyze?: () => void;
  isAuthenticated?: boolean;
}

function formatPostedAt(isoDate: string | null): string {
  if (!isoDate) return '';
  try {
    const diff = Math.floor((Date.now() - new Date(isoDate).getTime()) / 86400000);
    if (diff === 0) return 'hoje';
    if (diff === 1) return 'ontem';
    if (diff < 7) return `há ${diff} dias`;
    if (diff < 30) return `há ${Math.floor(diff / 7)} sem.`;
    return new Date(isoDate).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  } catch { return ''; }
}

const FAKE_SCORE = 82;

export function PublicJobCard({ job, onAnalyze, isAuthenticated = false }: PublicJobCardProps) {
  const [expanded, setExpanded] = useState(false);

  const sourceMeta = getSourceMeta(job.source);
  const postedLabel = formatPostedAt(job.postedAt);

  const handleAnalyze = () => {
    if (onAnalyze) { onAnalyze(); return; }
    if (job.description || job.descriptionSnippet) {
      sessionStorage.setItem('cvstriker:pending_job_description', job.description ?? job.descriptionSnippet);
    }
    window.location.href = '/login?redirect=/dashboard/analisar';
  };

  return (
    <article className="relative bg-surface border border-border rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 hover:shadow-lg hover:border-accent/30 transition-all duration-200 group">

      {/* Header row */}
      <div className="flex items-start gap-3">
        <CompanyAvatar company={job.company} />
        <div className="flex-1 min-w-0">
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <h3 className="font-bold text-base text-dark leading-snug line-clamp-2 group-hover:text-accent hover:text-accent transition-colors">
              {job.title}
            </h3>
          </a>
          <p className="text-sm font-semibold text-muted mt-0.5">{job.company}</p>
        </div>

        {/* Locked score teaser — só para não-autenticados */}
        {!isAuthenticated && (
          <button
            type="button"
            className="shrink-0 relative cursor-pointer"
            onClick={handleAnalyze}
            aria-label="Ver seu score de compatibilidade — crie uma conta"
          >
            <div className="w-14 h-14 rounded-full border-2 border-dashed border-accent/40 flex items-center justify-center bg-accent/5 relative overflow-hidden">
              <span className="text-lg font-black text-accent blur-[3px] select-none">{FAKE_SCORE}</span>
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface/70 backdrop-blur-[1px]">
                <svg className="w-4 h-4 text-accent" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
                  <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            <p className="text-[9px] font-bold text-accent text-center mt-0.5 uppercase tracking-wide">Seu score</p>
          </button>
        )}
      </div>

      {/* Meta badges */}
      <div className="flex flex-wrap gap-1.5 items-center">
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${sourceMeta.badge}`}>
          {sourceMeta.label || job.source}
        </span>
        {job.location && (
          <span className="inline-flex items-center gap-1 text-xs text-muted bg-surface-muted px-2.5 py-1 rounded-full">
            <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {job.location}
          </span>
        )}
        {job.seniority && (
          <span className="text-xs text-muted bg-surface-muted px-2.5 py-1 rounded-full">
            {job.seniority}
          </span>
        )}
        {job.isRemote && (
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            Remoto
          </span>
        )}
        {postedLabel && (
          <span className="text-xs text-muted/50 ml-auto">{postedLabel}</span>
        )}
      </div>

      {/* Match label — só quando autenticado e score real disponível */}
      {isAuthenticated && job.matchScore > 0 && (() => {
        const lbl = matchLabel(job.matchScore);
        return (
          <div className={`inline-flex items-center gap-1.5 self-start text-xs font-bold px-2.5 py-1 rounded-full ${lbl.cls}`}>
            {lbl.text}
            <span className="font-black">{job.matchScore}</span>
          </div>
        );
      })()}

      {/* Snippet */}
      {job.descriptionSnippet && (
        <div>
          <p className={`text-sm text-muted leading-relaxed ${expanded ? '' : 'line-clamp-3'}`}>
            {job.descriptionSnippet}
          </p>
          {job.descriptionSnippet.length > 150 && (
            <button
              type="button"
              onClick={() => setExpanded(x => !x)}
              className="text-xs font-semibold text-accent hover:text-accent/80 mt-1 transition-colors"
            >
              {expanded ? 'Ver menos' : 'Ver mais'}
            </button>
          )}
        </div>
      )}

      {/* Score teaser bar — só para não-autenticados */}
      {!isAuthenticated && (
        <button
          type="button"
          className="flex items-center gap-2.5 bg-accent/5 border border-accent/15 rounded-xl px-3 py-2 cursor-pointer hover:bg-accent/10 transition-colors w-full text-left"
          onClick={handleAnalyze}
          aria-label="Desbloquear score de compatibilidade"
        >
          <svg className="w-3.5 h-3.5 text-accent shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
            <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
          </svg>
          <p className="text-xs font-semibold text-accent flex-1">
            Seu score de compatibilidade com essa vaga está bloqueado
          </p>
          <span className="text-xs font-bold text-accent whitespace-nowrap">Ver →</span>
        </button>
      )}

      {/* Actions */}
      <div className="flex gap-2 mt-auto">
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="flex-1 text-center text-sm font-semibold px-4 py-2.5 rounded-xl border border-border text-dark hover:bg-surface-muted transition-colors"
        >
          Ver vaga ↗
        </a>
        <button
          type="button"
          onClick={handleAnalyze}
          className="flex-1 text-sm font-bold px-4 py-2.5 rounded-xl text-white transition-all duration-150 hover:opacity-90 hover:-translate-y-px active:translate-y-0"
          style={{ background: 'var(--gradient-cta)' }}
        >
          Analisar meu CV →
        </button>
      </div>
    </article>
  );
}

// ── Conversion card (inserido no grid a cada N cards) ─────────────────────────
interface ConversionCardProps {
  query: string;
}

export function ConversionCard({ query }: ConversionCardProps) {
  return (
    <div className="col-span-full bg-gradient-to-br from-accent/8 via-purple-50/50 to-accent/5 border-2 border-accent/25 rounded-2xl p-6 md:p-8 text-center relative overflow-hidden">
      <div aria-hidden className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-accent/10 blur-2xl pointer-events-none" />
      <div aria-hidden className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-purple-400/10 blur-2xl pointer-events-none" />

      <p className="text-xl md:text-2xl font-black text-dark mb-2 leading-tight">
        Seu currículo passa no filtro ATS<br className="hidden sm:block" /> das vagas de <em className="not-italic text-accent">{query || 'sua área'}</em>?
      </p>
      <p className="text-sm text-muted max-w-sm mx-auto mb-6">
        75% dos CVs são rejeitados antes de um humano ler. Veja seu score de compatibilidade real em 90 segundos — de graça.
      </p>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <a
          href="/login?tab=register"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white font-bold text-sm transition-all duration-150 hover:opacity-90 hover:-translate-y-px"
          style={{ background: 'var(--gradient-cta)', boxShadow: '0 4px 16px rgba(107,79,255,0.35)' }}
        >
          ✨ Criar conta grátis — buscas ilimitadas
        </a>
        <a
          href="/login"
          className="inline-flex items-center justify-center px-6 py-3 rounded-xl font-semibold text-sm border border-border text-dark hover:bg-surface-muted transition-colors"
        >
          Já tenho conta
        </a>
      </div>
    </div>
  );
}
