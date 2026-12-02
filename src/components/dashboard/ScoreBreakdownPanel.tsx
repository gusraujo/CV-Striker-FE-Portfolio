'use client';

import { ScoreBreakdown } from '@/lib/types';

function KeywordBadges({
  keywords,
  variant,
}: {
  keywords: string[];
  variant: 'found' | 'missing';
}) {
  const badgeClass =
    variant === 'found'
      ? 'bg-green-50 text-green-700 text-xs px-2 py-0.5 rounded-full font-medium'
      : 'bg-accent/15 text-accent text-xs px-2 py-0.5 rounded-full font-medium';

  return (
    <div className="flex flex-wrap gap-1.5">
      {keywords.map((kw) => (
        <span key={kw} className={badgeClass}>
          {kw}
        </span>
      ))}
    </div>
  );
}

export function ScoreBreakdownPanel({
  breakdown,
}: {
  breakdown: ScoreBreakdown;
  semanticScore?: number;
}) {
  return (
    <div className="space-y-4">
      {breakdown.totalKeywords > 0 && (
        <>
          <div className="border-t border-border" />

          <div className="space-y-3">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-dark/70">
                Presentes no seu currículo ({breakdown.keywordsFound}):
              </p>
              {breakdown.matchedKeywords.length > 0 ? (
                <KeywordBadges keywords={breakdown.matchedKeywords} variant="found" />
              ) : (
                <span className="text-xs text-muted">Nenhuma</span>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-dark/70">
                Ausentes — afetam o ATS ({breakdown.missingKeywords.length}):
              </p>
              {breakdown.missingKeywords.length > 0 ? (
                <KeywordBadges keywords={breakdown.missingKeywords} variant="missing" />
              ) : (
                <span className="text-xs text-muted">Nenhuma</span>
              )}
            </div>
          </div>
        </>
      )}

      {breakdown.penaltyFactor != null && breakdown.penaltyFactor < 1 && (
        <>
          <div className="border-t border-border" />
          <div className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-3 py-2.5">
            <span className="mt-0.5 text-red-500 shrink-0">⚠</span>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-red-700">
                Penalidade aplicada — score reduzido para {Math.round(breakdown.penaltyFactor * 100)}%
              </p>
              {breakdown.penaltyReason && (
                <p className="text-xs text-red-600">{breakdown.penaltyReason}</p>
              )}
            </div>
          </div>
        </>
      )}

      {/* Estrutura do CV — só exibe se detectou ao menos uma seção (garante dados válidos) */}
      {(breakdown.detectedSections?.length ?? 0) > 0 && (
        <>
          <div className="border-t border-border" />
          <div className="space-y-3">
            <p className="text-xs font-semibold text-dark/50 uppercase">
              Estrutura do CV
            </p>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-dark/70">Seções detectadas:</p>
              <div className="flex flex-wrap gap-1.5">
                {breakdown.detectedSections!.map((s) => (
                  <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200 font-medium">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            {(breakdown.missingSections?.length ?? 0) > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-dark/70">Seções ausentes:</p>
                <div className="flex flex-wrap gap-1.5">
                  {breakdown.missingSections!.map((s) => (
                    <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 font-medium">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(breakdown.weakSections?.length ?? 0) > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-dark/70">Pontos fracos:</p>
                <div className="flex flex-wrap gap-1.5">
                  {breakdown.weakSections!.map((s) => (
                    <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}


      {((breakdown.extractedTechSkills?.length ?? 0) > 0 ||
        (breakdown.extractedSoftSkills?.length ?? 0) > 0) && (
        <>
          <div className="border-t border-border" />

          <div className="space-y-3">
            <p className="text-xs font-semibold text-dark/50 uppercase mb-2">
              Competências detectadas no seu currículo
            </p>

            {(breakdown.extractedTechSkills?.length ?? 0) > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-dark/70">Técnicas:</p>
                <div className="flex flex-wrap gap-1.5">
                  {breakdown.extractedTechSkills!.map((skill) => (
                    <span
                      key={skill}
                      className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(breakdown.extractedSoftSkills?.length ?? 0) > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-dark/70">Comportamentais:</p>
                <div className="flex flex-wrap gap-1.5">
                  {breakdown.extractedSoftSkills!.map((skill) => (
                    <span
                      key={skill}
                      className="bg-purple-50 text-purple-700 text-xs px-2 py-0.5 rounded-full font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
