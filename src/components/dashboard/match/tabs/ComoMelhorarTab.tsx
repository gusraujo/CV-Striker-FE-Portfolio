'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/shared/Card';
import { CollapsibleCard } from '@/components/shared/CollapsibleCard';
import { ImprovementGuidePanel } from '@/components/dashboard/ImprovementGuidePanel';
import { Icon } from '@/components/shared/Icon';
import { track } from '@/lib/analytics';
import { MatchResult } from '@/lib/types';

const VISIBLE_SUGGESTIONS = 6;

const suggestionTagConfig: Record<string, { label: string; bg: string; text: string; border: string; grad: string }> = {
  HABILIDADE:  { label: 'Habilidade',   bg: 'bg-violet-50',  text: 'text-violet-600',  border: 'border-violet-200',  grad: 'from-violet-400 to-violet-600' },
  EXPERIENCIA: { label: 'Experiência',  bg: 'bg-amber-50',   text: 'text-amber-600',   border: 'border-amber-200',   grad: 'from-amber-400 to-orange-500' },
  FORMATO:     { label: 'Formato',      bg: 'bg-sky-50',     text: 'text-sky-600',     border: 'border-sky-200',     grad: 'from-sky-400 to-blue-500' },
  CERTIFICACAO:{ label: 'Certificação', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', grad: 'from-emerald-400 to-teal-500' },
  IDIOMA:      { label: 'Idioma',       bg: 'bg-blue-50',    text: 'text-blue-600',    border: 'border-blue-200',    grad: 'from-blue-400 to-indigo-500' },
};

// Tags de alto impacto em score ATS (resolver primeiro)
const HIGH_IMPACT_TAGS = new Set(['HABILIDADE', 'EXPERIENCIA']);

function parseSuggestion(raw: string): { tag: string | null; text: string } {
  const m = raw.match(/^\[(HABILIDADE|EXPERIÊNCIA|EXPERIENCIA|FORMATO|CERTIFICAÇÃO|CERTIFICACAO|IDIOMA)\]\s*/i);
  if (!m) return { tag: null, text: raw.trim() };
  const tag = m[1].toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return { tag, text: raw.slice(m[0].length).trim() };
}

function splitByPriority(suggestions: string[]): {
  first: Array<{ raw: string; tag: string | null; text: string }>;
  later: Array<{ raw: string; tag: string | null; text: string }>;
} {
  const parsed = suggestions.map((raw) => ({ raw, ...parseSuggestion(raw) }));
  const first = parsed.filter((s) => s.tag === null || HIGH_IMPACT_TAGS.has(s.tag));
  const later = parsed.filter((s) => s.tag !== null && !HIGH_IMPACT_TAGS.has(s.tag));
  return { first, later };
}

function ChecklistRow({
  item,
  index,
}: {
  item: { tag: string | null; text: string };
  index: number;
}) {
  const cfg = item.tag ? suggestionTagConfig[item.tag] : null;
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-muted text-[10px] font-black tabular-nums text-muted ring-1 ring-border">
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">
        {cfg && (
          <span className={`mb-1 inline-block text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
            {cfg.label}
          </span>
        )}
        <p className="text-sm leading-relaxed text-dark/75">{item.text}</p>
      </div>
    </div>
  );
}

function SuggestionCard({ suggestion, index }: { suggestion: string; index: number }) {
  const tagMatch = suggestion.match(/^\[(HABILIDADE|EXPERIÊNCIA|EXPERIENCIA|FORMATO|CERTIFICAÇÃO|CERTIFICACAO|IDIOMA)\]\s*/i);
  const rawTag = tagMatch ? tagMatch[1].toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '') : null;
  const text = tagMatch ? suggestion.slice(tagMatch[0].length) : suggestion;
  const cfg = rawTag ? suggestionTagConfig[rawTag] : null;
  return (
    <div className="flex flex-col gap-2.5 p-4 bg-surface border border-border/60 rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.06)] hover:border-accent/20 hover:shadow-[0_3px_10px_rgba(107,79,255,0.10)] transition-all duration-200">
      <div className="flex items-center gap-2">
        <span className={`w-6 h-6 rounded-full bg-gradient-to-br ${cfg?.grad ?? 'from-accent/50 to-accent'} flex items-center justify-center text-[11px] font-bold text-white tabular-nums shrink-0`}>
          {index + 1}
        </span>
        {cfg && (
          <span className={`text-[11px] font-semibold tracking-wide uppercase px-2.5 py-0.5 rounded-full border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
            {cfg.label}
          </span>
        )}
      </div>
      <p className="text-sm text-dark/70 leading-relaxed">{text}</p>
    </div>
  );
}

function SuggestionsPanel({ suggestions }: { suggestions: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = suggestions.slice(0, VISIBLE_SUGGESTIONS);
  const extra = suggestions.slice(VISIBLE_SUGGESTIONS);
  const hasMore = extra.length > 0;
  return (
    <CollapsibleCard title="Sugestões de melhoria" defaultOpen>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {visible.map((s, i) => <SuggestionCard key={i} suggestion={s} index={i} />)}
      </div>
      {hasMore && (
        <div className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
          <div className="overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-3">
              {extra.map((s, i) => <SuggestionCard key={i} suggestion={s} index={VISIBLE_SUGGESTIONS + i} />)}
            </div>
          </div>
        </div>
      )}
      {hasMore && (
        <button onClick={() => setExpanded(v => !v)}
          className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-border/60 text-sm font-semibold text-dark/50 hover:text-accent hover:border-accent/30 hover:bg-accent/5 transition-all duration-200">
          {expanded
            ? <><span className="text-xs">▲</span> Mostrar menos</>
            : <><span className="text-xs">▼</span> Ver mais {extra.length} sugestões</>}
        </button>
      )}
    </CollapsibleCard>
  );
}

interface Props { result: MatchResult; matchId: string; }

export function ComoMelhorarTab({ result, matchId }: Props) {
  const suggestions = result.suggestions ?? [];
  const opportunities = result.improvementOpportunities ?? [];

  if (suggestions.length === 0 && opportunities.length === 0) {
    return (
      <Card hoverable={false} className="py-10 text-center">
        <p className="text-sm text-muted">Nenhuma sugestão disponível para esta análise.</p>
      </Card>
    );
  }

  const { first, later } = splitByPriority(suggestions);

  // Limites de exibição no checklist: máx. 3 de alta prioridade + 2 secundários
  const firstSlice = first.slice(0, 3);
  const laterSlice = later.slice(0, 2);

  return (
    <div className="space-y-4">
      {/* Checklist priorizado */}
      {suggestions.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <p className="mb-4 text-[11px] font-bold uppercase tracking-widest text-muted">O que fazer agora</p>

          {firstSlice.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-danger shrink-0" />
                <p className="text-xs font-bold text-dark">Fazer primeiro — maior impacto no score</p>
              </div>
              <div className="space-y-3 pl-3.5 border-l-2 border-danger/20">
                {firstSlice.map((item, i) => (
                  <ChecklistRow key={i} item={item} index={i} />
                ))}
              </div>
            </div>
          )}

          {laterSlice.length > 0 && (
            <div className={`space-y-3 ${firstSlice.length > 0 ? 'mt-4 pt-4 border-t border-border' : ''}`}>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-muted/50 shrink-0" />
                <p className="text-xs font-bold text-dark/60">Fazer depois — ajustes secundários</p>
              </div>
              <div className="space-y-3 pl-3.5 border-l-2 border-border">
                {laterSlice.map((item, i) => (
                  <ChecklistRow key={i} item={item} index={firstSlice.length + i} />
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
            <Link
              href={`/dashboard/historico/${matchId}/cv-builder`}
              onClick={() => track('resume_builder_opened_from_analysis', { match_id: matchId, origin: 'checklist_callout' })}
            >
              <button className="inline-flex items-center gap-1.5 rounded-xl border border-accent bg-accent px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-accent/90">
                <Icon name="PenLine" size={13} strokeWidth={2.4} />
                Aplicar no CV
              </button>
            </Link>
            <Link
              href="/dashboard/vagas"
              onClick={() => track('checklist_action_clicked', { action: 'buscar_vagas', match_id: matchId })}
            >
              <button className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-muted transition-colors hover:border-accent/30 hover:text-dark">
                <Icon name="Briefcase" size={13} strokeWidth={2.4} />
                Buscar vagas similares
              </button>
            </Link>
          </div>
        </div>
      )}

      {suggestions.length > 0 && <SuggestionsPanel suggestions={suggestions} />}
      {opportunities.length > 0 && <ImprovementGuidePanel opportunities={opportunities} />}
    </div>
  );
}
