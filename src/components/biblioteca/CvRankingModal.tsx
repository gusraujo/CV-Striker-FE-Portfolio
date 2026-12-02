'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/shared/Icon';
import { Button } from '@/components/shared/Button';
import { CvProfileListItem, CvRankResult } from '@/lib/types';
import { rankCvProfiles } from '@/lib/api';
import { track } from '@/lib/analytics';

interface CvRankingModalProps {
  isOpen: boolean;
  jobDescription: string;
  profiles?: Pick<CvProfileListItem, 'id' | 'name' | 'targetRole' | 'isPrimary'>[];
  onSelect: (cvProfileId: string) => void;
  onSkip: () => void;
  onClose: () => void;
}

const TIMEOUT_MS = 3000;

function ScoreBar({ score }: { score: number }) {
  const color =
    score >= 70 ? 'bg-success' : score >= 45 ? 'bg-warning' : 'bg-danger';
  return (
    <div className="flex items-center gap-2 flex-1">
      <div className="flex-1 h-1.5 bg-surface-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className={`text-xs font-bold tabular-nums w-8 text-right ${
        score >= 70 ? 'text-success' : score >= 45 ? 'text-warning' : 'text-danger'
      }`}>
        {score}
      </span>
    </div>
  );
}

function RankCard({
  result,
  rank,
  expanded,
  onExpand,
  onSelect,
}: {
  result: CvRankResult;
  rank: number;
  expanded: boolean;
  onExpand: () => void;
  onSelect: (rank: number, score: number) => void;
}) {
  const isTop = rank === 0;
  return (
    <div className={[
      'rounded-xl border transition-all',
      isTop ? 'border-accent/30 bg-accent/4' : 'border-border bg-surface',
    ].join(' ')}>
      <div className="p-3.5">
        <div className="flex items-start gap-3">
          {/* Rank badge */}
          <div className={[
            'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold',
            isTop ? 'bg-accent text-white' : 'bg-surface-muted text-muted',
          ].join(' ')}>
            {rank + 1}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
              <p className="font-bold text-dark text-sm leading-snug">{result.name}</p>
              {isTop && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent text-white text-[11px] font-bold">
                  <Icon name="Sparkles" size={10} strokeWidth={2.5} />
                  Recomendado
                </span>
              )}
            </div>
            <p className="text-xs text-muted truncate">{result.targetRole}</p>

            {/* Score bar */}
            <div className="mt-2">
              <ScoreBar score={result.score} />
            </div>

            {/* Matched keywords */}
            {result.matchedKeywords.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {result.matchedKeywords.slice(0, 4).map((kw) => (
                  <span key={kw} className="text-[10px] px-1.5 py-0.5 rounded-md bg-success/10 text-success font-semibold">
                    ✓ {kw}
                  </span>
                ))}
                {result.matchedKeywords.length > 4 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-surface-muted text-muted font-semibold">
                    +{result.matchedKeywords.length - 4}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* "Ver por quê" expand */}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onExpand();
              if (!expanded) track('cv_ranking_why_expanded', { cv_id: result.cvProfileId, score: result.score });
            }}
            className="flex items-center gap-1 text-xs text-muted hover:text-dark font-semibold transition-colors"
          >
            <Icon name={expanded ? 'ChevronUp' : 'ChevronDown'} size={12} strokeWidth={2.5} />
            {expanded ? 'Ocultar detalhes' : 'Ver por quê'}
          </button>
          <div className="flex-1" />
          <Button variant="primary" size="sm" onClick={() => onSelect(rank, result.score)}>
            Usar este CV
          </Button>
        </div>

        {/* Expanded explanation */}
        {expanded && (
          <div className="mt-3 pt-3 border-t border-border/60 space-y-2 animate-fade-up">
            <p className="text-xs text-dark leading-relaxed">{result.explanation}</p>
            {result.missingKeywords.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold text-muted mb-1">Keywords ausentes:</p>
                <div className="flex flex-wrap gap-1">
                  {result.missingKeywords.slice(0, 6).map((kw) => (
                    <span key={kw} className="text-[10px] px-1.5 py-0.5 rounded-md bg-danger/8 text-danger font-semibold">
                      ✗ {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function CvRankingModal({ isOpen, jobDescription, profiles = [], onSelect, onSkip, onClose }: CvRankingModalProps) {
  const [results, setResults] = useState<CvRankResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [timedOut, setTimedOut] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setTimedOut(false);
    setResults([]);
    setExpandedId(null);

    const timeout = setTimeout(() => {
      setTimedOut(true);
      setLoading(false);
      track('cv_ranking_timeout_fallback');
    }, TIMEOUT_MS);

    rankCvProfiles(jobDescription)
      .then((ranked) => {
        clearTimeout(timeout);
        setResults(ranked);
        setLoading(false);
        track('cv_ranking_modal_opened', {
          cv_count: ranked.length,
          job_description_length: jobDescription.length,
        });
      })
      .catch(() => {
        clearTimeout(timeout);
        setTimedOut(true);
        setLoading(false);
      });

    return () => clearTimeout(timeout);
  }, [isOpen, jobDescription]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: 'rgba(36,22,75,0.40)', backdropFilter: 'blur(4px)', animation: 'backdropIn 0.2s ease both' }}
      onClick={(e) => { if (e.currentTarget === e.target) onClose(); }}
    >
      <style>{`
        @keyframes backdropIn { from { opacity:0 } to { opacity:1 } }
        @keyframes modalIn { from { opacity:0; transform:translateY(16px) scale(0.98) } to { opacity:1; transform:translateY(0) scale(1) } }
      `}</style>

      <div
        className="relative w-full bg-surface rounded-2xl shadow-2xl border border-border overflow-hidden"
        style={{ maxWidth: 480, maxHeight: '85vh', overflowY: 'auto', animation: 'modalIn 0.22s cubic-bezier(0.16,1,0.3,1) both' }}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-surface border-b border-border px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">Biblioteca de Currículos</p>
            <h2 className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
              Qual currículo usar para esta vaga?
            </h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-dark hover:bg-surface-muted transition-colors">
            <Icon name="X" size={16} strokeWidth={2.2} />
          </button>
        </div>

        <div className="p-5">

          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center gap-4 py-10 animate-fade-up">
              <div
                className="w-10 h-10 rounded-full border-2 animate-spin"
                style={{ borderColor: 'rgba(107,79,255,0.15)', borderTopColor: 'var(--color-accent)' }}
              />
              <div className="text-center">
                <p className="font-semibold text-dark text-sm">Selecionando o melhor currículo...</p>
                <p className="text-xs text-muted mt-0.5">Comparando com a descrição da vaga</p>
              </div>
            </div>
          )}

          {/* Timeout / erro — seleção manual */}
          {!loading && timedOut && (
            <div className="animate-fade-up space-y-3">
              <div className="flex items-center gap-2 p-3.5 rounded-xl bg-warning/8 border border-warning/20">
                <Icon name="AlertCircle" size={16} strokeWidth={2} className="text-warning shrink-0" />
                <p className="text-sm text-dark">Ranking demorou mais que o esperado. Escolha manualmente.</p>
              </div>
              {profiles.length > 0 ? (
                <div className="space-y-2">
                  {profiles.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => { onSelect(p.id); onClose(); }}
                      className="w-full flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-left hover:border-accent/40 hover:bg-accent/4 transition-colors"
                    >
                      <span className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-sm shrink-0" style={{ background: 'var(--color-accent)' }}>
                        {p.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-dark text-sm truncate">{p.name}</p>
                        {p.targetRole && <p className="text-xs text-muted truncate">{p.targetRole}</p>}
                      </div>
                      {p.isPrimary && (
                        <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent/10 text-accent">Base</span>
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted">Selecione qual currículo deseja usar para esta análise ou pule para usar o padrão.</p>
              )}
            </div>
          )}

          {/* Resultados do ranking */}
          {!loading && !timedOut && results.length > 0 && (
            <div className="space-y-2.5 animate-fade-up">
              <p className="text-xs text-muted mb-3">
                A IA comparou seus currículos com a descrição da vaga e encontrou:
              </p>
              {results.map((r, i) => (
                <RankCard
                  key={r.cvProfileId}
                  result={r}
                  rank={i}
                  expanded={expandedId === r.cvProfileId}
                  onExpand={() => setExpandedId(expandedId === r.cvProfileId ? null : r.cvProfileId)}
                  onSelect={(chosenRank, score) => {
                    if (chosenRank === 0) {
                      track('cv_ranking_accepted', { rank_position: 0, score });
                    } else {
                      track('cv_ranking_overridden', { recommended_rank: 0, chosen_rank: chosenRank });
                    }
                    onSelect(r.cvProfileId);
                    onClose();
                  }}
                />
              ))}
            </div>
          )}

          {/* Sem resultados */}
          {!loading && !timedOut && results.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8 animate-fade-up">
              <Icon name="FileX" size={32} strokeWidth={1.5} className="text-muted" />
              <p className="text-sm text-dark font-semibold">Nenhum currículo encontrado</p>
              <p className="text-xs text-muted text-center">Crie um currículo na biblioteca antes de analisar uma vaga.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-surface border-t border-border px-5 py-4 flex gap-3">
          <Button variant="secondary" size="md" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={() => { onSkip(); onClose(); }}
            className="flex items-center gap-1.5"
          >
            <Icon name="SkipForward" size={14} strokeWidth={2.5} />
            Pular seleção
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
