'use client';

import { SemanticMatchResult, SemanticSkillMatch } from '@/lib/types';

function similarityBadgeClass(similarity: number): string {
  if (similarity >= 0.8) return 'bg-green-50 text-green-700';
  if (similarity >= 0.6) return 'bg-amber-50 text-amber-700';
  return 'bg-accent/15 text-accent';
}

function SkillMatchRow({
  match,
  isLast,
}: {
  match: SemanticSkillMatch;
  isLast: boolean;
}) {
  const pct = Math.round(match.similarity * 100);
  return (
    <div
      className={`grid grid-cols-[1fr_auto_1fr_auto] items-center gap-x-3 py-2 text-xs ${
        isLast ? '' : 'border-b border-border'
      }`}
    >
      <span className="text-dark/80 truncate">{match.cvSkill}</span>
      <span className="text-dark/30 font-semibold shrink-0">
        {match.isExactMatch ? '=' : '\u2248'}
      </span>
      <span className="text-dark/80 truncate">{match.jobRequirement}</span>
      <span
        className={`shrink-0 px-2 py-0.5 rounded-full font-semibold text-[11px] ${similarityBadgeClass(
          match.similarity
        )}`}
      >
        {pct}%
      </span>
    </div>
  );
}

export function SemanticSkillsPanel({ semantic }: { semantic: SemanticMatchResult }) {
  const matchedSkills = semantic.matchedSkills ?? [];
  const unmatchedRequiredSkills = semantic.unmatchedRequiredSkills ?? [];
  const unmatchedNiceToHave = semantic.unmatchedNiceToHave ?? [];

  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold uppercase text-dark/50">
        O ATS reconheceria sua experiência como equivalente?
      </p>

      {matchedSkills.length > 0 ? (
        <div>
          <p className="text-xs font-semibold text-dark/60 mb-2">
            Seu currículo cobre esses requisitos
          </p>

          <div className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-x-3 pb-1 mb-1 border-b border-border">
            <span className="text-[10px] font-bold text-dark/40 uppercase">Seu currículo</span>
            <span />
            <span className="text-[10px] font-bold text-dark/40 uppercase">Vaga exige</span>
            <span className="text-[10px] font-bold text-dark/40 uppercase text-right">Aderência</span>
          </div>

          {matchedSkills.map((match, i) => (
            <SkillMatchRow
              key={`${match.cvSkill}-${match.jobRequirement}-${i}`}
              match={match}
              isLast={i === matchedSkills.length - 1}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">Nenhuma correspondência semântica encontrada.</p>
      )}

      {unmatchedRequiredSkills.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-dark/60">
            Requisitos que não aparecem no currículo:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {unmatchedRequiredSkills.map((skill) => (
              <span
                key={skill}
                className="bg-accent/15 text-accent text-xs px-2 py-0.5 rounded-full font-medium"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {unmatchedNiceToHave.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-dark/60">
            Diferenciais que você pode mencionar:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {unmatchedNiceToHave.map((skill) => (
              <span
                key={skill}
                className="bg-light text-dark/60 text-xs px-2 py-0.5 rounded-full font-medium border border-border"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
