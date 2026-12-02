import { MatchResult } from '@/lib/types';

interface Props {
  result: MatchResult;
}

export function PerspectivePanels({ result }: Props) {
  const hasRecruiter = Boolean(result.recruiterSummary);
  const hasAts = Boolean(result.atsReading);

  if (!hasRecruiter && !hasAts) return null;

  const bothExist = hasRecruiter && hasAts;

  return (
    <div className={`grid grid-cols-1 gap-4 ${bothExist ? 'sm:grid-cols-2' : ''}`}>
      {hasRecruiter && (
        <div className="bg-accent/5 border border-accent/20 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <svg
                width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                className="text-accent shrink-0" aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              </svg>
              <p className="text-sm font-bold text-dark">Como o recrutador vai ler</p>
            </div>
            <span className="tag-purple text-[11px] font-semibold px-2.5 py-1 rounded-full">
              6–10 seg
            </span>
          </div>
          <p className="text-xs text-muted leading-relaxed">
            Em média, recrutadores decidem em 6 a 10 segundos se continuam lendo o CV.
          </p>
          <p className="text-sm text-dark/80 leading-relaxed">{result.recruiterSummary}</p>
        </div>
      )}

      {hasAts && (
        <div className="bg-warning/5 border border-warning/20 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <svg
                width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                className="text-warning shrink-0" aria-hidden="true"
              >
                <rect x="4" y="4" width="16" height="16" rx="2" />
                <rect x="9" y="9" width="6" height="6" />
                <path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2" />
              </svg>
              <p className="text-sm font-bold text-dark">Como o ATS vai filtrar</p>
            </div>
            <span className="tag-amber text-[11px] font-semibold px-2.5 py-1 rounded-full">
              Antes do humano
            </span>
          </div>
          <p className="text-xs text-muted leading-relaxed">
            O sistema elimina CVs automaticamente antes de qualquer recrutador ver.
          </p>
          <p className="text-sm text-dark/80 leading-relaxed">{result.atsReading}</p>
        </div>
      )}
    </div>
  );
}
