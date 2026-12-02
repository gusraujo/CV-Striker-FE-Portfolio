'use client';

import { CollapsibleCard } from '@/components/shared/CollapsibleCard';
import { ImprovementOpportunity } from '@/lib/types';

type ImprovementGuidePanelProps = {
  opportunities: ImprovementOpportunity[];
};

const impactStyles: Record<string, string> = {
  ALTA: 'tag-red',
  MEDIA: 'tag-amber',
  BAIXA: 'tag-gray',
};

const categoryLabels: Record<string, string> = {
  ATS: 'ATS',
  FORMATO: 'Formato',
  CONTEUDO: 'Conteúdo',
  EXPERIENCIA: 'Experiência',
};

function impactLabel(impact: string) {
  return impact === 'ALTA' ? 'Alto impacto' : impact === 'MEDIA' ? 'Médio impacto' : 'Baixo impacto';
}

function confidenceLabel(confidence: number) {
  if (confidence >= 80) return 'Confiança alta';
  if (confidence >= 60) return 'Confiança média';
  return 'Confiança baixa';
}

function confidenceStyle(confidence: number) {
  if (confidence >= 80) return 'tag-emerald';
  if (confidence >= 60) return 'tag-blue';
  return 'tag-gray';
}

export function ImprovementGuidePanel({ opportunities }: ImprovementGuidePanelProps) {
  if (!opportunities.length) return null;

  const badge = (
    <span className="text-xs font-semibold text-dark/40 bg-surface-muted px-3 py-1 rounded-full">
      {opportunities.length} sugest{opportunities.length === 1 ? 'ão' : 'ões'}
    </span>
  );

  return (
    <CollapsibleCard
      title="Como melhorar para esta vaga"
      subtitle="Os próximos passos abaixo estão priorizados por impacto e confiança da análise."
      badge={badge}
      defaultOpen
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {opportunities.map((opportunity, index) => (
          <div
            key={`${opportunity.title}-${index}`}
            className="rounded-2xl border border-border/70 bg-surface p-5 shadow-[0_2px_10px_rgba(0,0,0,0.04)]"
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="w-8 h-8 rounded-full bg-accent/10 text-accent text-sm font-bold inline-flex items-center justify-center shrink-0">
                {index + 1}
              </span>
              <div className="flex flex-wrap justify-end gap-2">
                <span
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                    impactStyles[opportunity.impact] ?? impactStyles.MEDIA
                  }`}
                >
                  {impactLabel(opportunity.impact)}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${confidenceStyle(opportunity.confidence)}`}
                >
                  {confidenceLabel(opportunity.confidence)}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <h4 className="text-base font-bold text-dark leading-tight">{opportunity.title}</h4>
                  <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-dark/5 text-dark/55">
                    {categoryLabels[opportunity.category] ?? opportunity.category}
                  </span>
                </div>
                <p className="text-sm text-dark/70 leading-relaxed">{opportunity.description}</p>
              </div>

              {opportunity.reason && (
                <div className="rounded-xl bg-surface-muted/70 px-3 py-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-dark/40 mb-1">
                    Por que isso importa
                  </p>
                  <p className="text-xs text-dark/65 leading-relaxed">{opportunity.reason}</p>
                </div>
              )}

              {opportunity.evidence.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-dark/40 mb-2">
                    Evidências usadas
                  </p>
                  <ul className="space-y-1.5">
                    {opportunity.evidence.slice(0, 3).map((item) => (
                      <li key={item} className="text-xs text-dark/65 flex gap-2 leading-relaxed">
                        <span className="text-accent font-bold shrink-0">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </CollapsibleCard>
  );
}
