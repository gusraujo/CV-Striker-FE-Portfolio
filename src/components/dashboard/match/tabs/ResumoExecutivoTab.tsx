'use client';

import { Card } from '@/components/shared/Card';
import { Icon } from '@/components/shared/Icon';
import { MatchResult } from '@/lib/types';
import { PerspectivePanels } from '@/components/dashboard/match/PerspectivePanels';
// Note: executiveDiagnosis is shown in MatchScoreOverview — not repeated here

function InsightsPanel({ result }: { result: MatchResult }) {
  const blocking = result.blockingReasons ?? result.dealBreakers ?? [];
  const confidence = result.analysisConfidence ?? null;
  const showConfidenceAlert = confidence !== null && confidence < 40;
  if (blocking.length === 0 && !showConfidenceAlert) return null;
  return (
    <div className="space-y-3">
      {showConfidenceAlert && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl border border-amber-200 bg-amber-50">
          <span className="text-amber-500 text-base leading-none mt-0.5 shrink-0">⚠</span>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-amber-800">Esta análise pode estar imprecisa</p>
            <p className="text-xs text-amber-700 leading-relaxed">
              O sistema identificou poucos dados estruturados no CV. Scores de formato e completude podem não refletir a realidade.
            </p>
          </div>
        </div>
      )}
      {blocking.length > 0 && (
        <Card hoverable={false}>
          <p className="text-xs font-semibold text-dark/60 uppercase tracking-wide mb-3">Fatores bloqueantes</p>
          <div className="flex flex-wrap gap-2">
            {blocking.map((r, i) => (
              <span key={i} className="text-xs px-3 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-700 font-medium">
                {r}
              </span>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

interface Props { result: MatchResult; }

export function ResumoExecutivoTab({ result }: Props) {
  const gaps = result.keywordGaps ?? [];

  const hasContent = Boolean(result.recruiterSummary) || Boolean(result.atsReading) || gaps.length > 0;

  return (
    <div className="space-y-4">

      {/* Perspectivas: recrutador e ATS */}
      <PerspectivePanels result={result} />

      {/* Keyword gaps */}
      {gaps.length > 0 && (
        <Card hoverable={false} className="space-y-3 border-warning/25 bg-warning/5">
          <div className="flex items-start gap-2">
            <Icon name="Tag" size={15} strokeWidth={2.5} className="text-warning mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-dark">Palavras-chave ausentes</p>
              <p className="text-xs text-muted mt-0.5">
                Termos que aparecem na vaga mas não estão no currículo — os filtros ATS eliminam candidatos por isso.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {gaps.map(kw => (
              <span key={kw} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-warning/10 text-warning border border-warning/20">
                {kw}
              </span>
            ))}
          </div>
        </Card>
      )}

      {/* Alertas de bloqueio / confiança */}
      <InsightsPanel result={result} />

      {/* Fallback quando análise ainda não tem campos qualitativos */}
      {!hasContent && (
        <Card hoverable={false} className="text-center py-10">
          <p className="text-sm text-muted">Resumo executivo indisponível para esta análise.</p>
        </Card>
      )}

    </div>
  );
}
