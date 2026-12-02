'use client';

import React from 'react';
import { CollapsibleCard } from '@/components/shared/CollapsibleCard';
import { ScoreBreakdownPanel } from '@/components/dashboard/ScoreBreakdownPanel';
import { SemanticSkillsPanel } from '@/components/dashboard/SemanticSkillsPanel';
import { ContentQuality, MatchResult, SeniorityMatch } from '@/lib/types';

const categoryLabels: Record<string, string> = {
  skills: 'Competências',
  experience: 'Experiência',
  education: 'Educação',
  languages: 'Idiomas',
  mustHave: 'Requisitos Obrigatórios',
};

const categoryIcons: Record<string, React.ReactElement> = {
  skills: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <defs><linearGradient id="gi-skills" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#818cf8"/><stop offset="100%" stopColor="#7c3aed"/></linearGradient></defs>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" stroke="url(#gi-skills)"/>
    </svg>
  ),
  experience: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <defs><linearGradient id="gi-exp" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#fbbf24"/><stop offset="100%" stopColor="#f97316"/></linearGradient></defs>
      <rect x="2" y="7" width="20" height="14" rx="2" stroke="url(#gi-exp)"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" stroke="url(#gi-exp)"/>
    </svg>
  ),
  education: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <defs><linearGradient id="gi-edu" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#34d399"/><stop offset="100%" stopColor="#0d9488"/></linearGradient></defs>
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" stroke="url(#gi-edu)"/>
      <path d="M6 12v5c3 3 9 3 12 0v-5" stroke="url(#gi-edu)"/>
    </svg>
  ),
  languages: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <defs><linearGradient id="gi-lang" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#38bdf8"/><stop offset="100%" stopColor="#3b82f6"/></linearGradient></defs>
      <circle cx="12" cy="12" r="10" stroke="url(#gi-lang)"/>
      <line x1="2" y1="12" x2="22" y2="12" stroke="url(#gi-lang)"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" stroke="url(#gi-lang)"/>
    </svg>
  ),
  mustHave: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <defs><linearGradient id="gi-must" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#fb7185"/><stop offset="100%" stopColor="#ec4899"/></linearGradient></defs>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" stroke="url(#gi-must)"/>
    </svg>
  ),
};

function Chip({ text, variant }: { text: string; variant: 'found' | 'missing' }) {
  if (variant === 'found') {
    return (
      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-normal"
        style={{
          background: 'linear-gradient(135deg, rgba(107,79,255,0.07) 0%, rgba(168,85,247,0.05) 100%)',
          color: 'var(--color-dark)',
          border: '1px solid rgba(107,79,255,0.55)',
        }}>
        <span className="text-[10px] font-bold leading-none shrink-0">✓</span>
        {text}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-normal"
      style={{
        background: 'linear-gradient(135deg, rgba(190,50,65,0.06) 0%, rgba(220,80,90,0.04) 100%)',
        color: 'var(--color-dark)',
        border: '1px solid rgba(190,50,65,0.28)',
      }}>
      <span className="text-[10px] font-bold leading-none shrink-0">✗</span>
      {text}
    </span>
  );
}

function CategoryChipGroup({
  label,
  items,
  variant,
}: {
  label: string;
  items: string[];
  variant: 'found' | 'missing';
}) {
  if (items.length === 0) return null;

  const labelClass = variant === 'found' ? 'text-green-700' : 'text-accent';
  return (
    <div className="space-y-1.5">
      <p className={`text-[10px] font-black uppercase tracking-[0.16em] ${labelClass}`}>
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, i) => (
          <Chip key={`${variant}-${item}-${i}`} text={item} variant={variant} />
        ))}
      </div>
    </div>
  );
}

function CategoryRow({ label, icon, cat }: { label: string; icon?: React.ReactElement; cat: { score: number; matched: string[]; missing: string[] } }) {
  const hasSignals = cat.matched.length > 0 || cat.missing.length > 0;
  return (
    <div className="py-3 first:pt-0 last:pb-0 space-y-2">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 w-40 shrink-0">
          {icon}
          <span className="text-sm font-medium text-dark">{label}</span>
        </div>
        <div className="flex items-center gap-2 flex-1">
          <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
            <div className="h-1.5 rounded-full transition-all duration-500 bg-gradient-to-r from-accent/40 to-accent" style={{ width: `${cat.score}%` }} />
          </div>
          <span className="text-xs font-bold text-accent w-7 text-right tabular-nums shrink-0">{cat.score}</span>
        </div>
      </div>
      {hasSignals ? (
        <div className="grid gap-3 pl-[calc(160px+0.75rem)] sm:pl-[calc(160px+0.75rem)]">
          <CategoryChipGroup label="No currículo" items={cat.matched} variant="found" />
          <CategoryChipGroup label="Faltando para a vaga" items={cat.missing} variant="missing" />
        </div>
      ) : (
        <div className="pl-[calc(160px+0.75rem)]">
          <span className="text-xs text-dark/30 italic">—</span>
        </div>
      )}
    </div>
  );
}

function AtsMetricRow({ label, score, hint }: { label: string; score: number; hint: string }) {
  return (
    <div className="py-2.5 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-dark/80 leading-tight">{label}</p>
          <p className="text-xs text-dark/45 leading-tight">{hint}</p>
        </div>
        <span className="text-xs font-bold tabular-nums text-accent shrink-0">{score}</span>
      </div>
      <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
        <div className="h-1.5 rounded-full transition-all duration-500 bg-gradient-to-r from-accent/40 to-accent" style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

function ContentQualityDetail({ cq }: { cq: ContentQuality }) {
  return (
    <div className="space-y-3 pt-4 border-t border-border/60">
      <p className="text-xs font-bold text-dark/60 uppercase tracking-wider">Melhorias sugeridas</p>
      {cq.improvements.length > 0 && (
        <ul className="space-y-2.5 pt-1">
          {cq.improvements.map((imp, i) => (
            <li key={i} className="flex gap-2.5 text-sm text-dark/70 leading-relaxed">
              <span className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white tabular-nums mt-0.5"
                style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)' }}>
                {i + 1}
              </span>
              {imp.replace(/^\[[^\]]+\]\s*/, '')}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SeniorityMatchDetail({ sm }: { sm: SeniorityMatch }) {
  return (
    <div className="space-y-3 pt-4 border-t border-border/60 flex flex-col items-end text-right">
      <p className="text-xs font-bold text-dark/60 uppercase tracking-wider">Senioridade</p>
      <div className="flex items-center gap-6">
        <div className="text-right">
          <p className="text-4xl font-bold text-dark/80 tabular-nums leading-none">{sm.estimatedYears}</p>
          <p className="text-xs text-dark/40 uppercase tracking-wide mt-1.5">anos estimados</p>
        </div>
        <span className="text-dark/20 text-2xl font-light">/</span>
        <div className="text-right">
          <p className="text-4xl font-bold text-dark/35 tabular-nums leading-none">{sm.requiredYears}</p>
          <p className="text-xs text-dark/40 uppercase tracking-wide mt-1.5">anos requeridos</p>
        </div>
      </div>
    </div>
  );
}

function AtsDetailPanel({ result }: { result: MatchResult }) {
  return (
    <CollapsibleCard title="🔬 Análise ATS Detalhada" defaultOpen>
      <div className="space-y-5">
        {result.scoreBreakdown != null && (
          <ScoreBreakdownPanel
            breakdown={result.scoreBreakdown}
            semanticScore={result.semanticMatch != null
              ? Math.round(
                  (result.semanticMatch.skillsSemanticScore * 0.5 +
                    result.semanticMatch.experienceSemanticScore * 0.3 +
                    result.semanticMatch.educationSemanticScore * 0.2) *
                    100
                )
              : undefined}
          />
        )}
        {result.semanticMatch != null && <SemanticSkillsPanel semantic={result.semanticMatch} />}
        <div className="divide-y divide-border/60">
          {result.parseabilityScore != null && (
            <AtsMetricRow label="Legibilidade ATS" score={result.parseabilityScore} hint="Detectabilidade do CV pelos filtros ATS" />
          )}
          {result.completenessScore != null && (
            <AtsMetricRow label="Completude do Perfil" score={result.completenessScore} hint="Seções relevantes preenchidas para esta vaga" />
          )}
          {result.contentQuality != null && (
            <AtsMetricRow label="Qualidade do Conteúdo" score={result.contentQuality.score} hint="Resultados quantificados e verbos de ação" />
          )}
          {result.seniorityMatch != null && (
            <AtsMetricRow label="Aderência de senioridade" score={result.seniorityMatch.score} hint="Alinhamento de anos de experiência com a vaga" />
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
          {result.contentQuality != null && <div className="sm:col-span-3"><ContentQualityDetail cq={result.contentQuality} /></div>}
          {result.seniorityMatch != null && <div className="sm:col-span-1"><SeniorityMatchDetail sm={result.seniorityMatch} /></div>}
        </div>
      </div>
    </CollapsibleCard>
  );
}

interface Props { result: MatchResult; }

export function CompatibilidadeTab({ result }: Props) {
  return (
    <div className="space-y-4">
      <CollapsibleCard title="Compatibilidade por categoria" defaultOpen>
        <div className="divide-y divide-border/60">
          {(['skills', 'experience', 'education', 'languages', 'mustHave'] as const).map((key) => (
            <CategoryRow key={key} label={categoryLabels[key]} icon={categoryIcons[key]} cat={result[key]} />
          ))}
        </div>
      </CollapsibleCard>

      {(result.parseabilityScore != null || result.completenessScore != null || result.contentQuality != null || result.seniorityMatch != null) && (
        <AtsDetailPanel result={result} />
      )}
    </div>
  );
}
