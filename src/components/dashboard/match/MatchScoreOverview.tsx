'use client';

import { Card } from '@/components/shared/Card';
import { MatchResult } from '@/lib/types';

function fitLevel(score: number): { label: string; textColor: string; bg: string; border: string } {
  if (score >= 85) return { label: 'Excelente',  textColor: '#15803d', bg: 'rgba(22,163,74,0.08)',  border: 'rgba(22,163,74,0.25)'  };
  if (score >= 70) return { label: 'Forte',      textColor: '#16a34a', bg: 'rgba(22,163,74,0.06)',  border: 'rgba(22,163,74,0.18)'  };
  if (score >= 55) return { label: 'Moderado',   textColor: '#b45309', bg: 'rgba(180,83,9,0.07)',   border: 'rgba(180,83,9,0.22)'   };
  return              { label: 'Baixo',      textColor: '#dc2626', bg: 'rgba(220,38,38,0.07)',  border: 'rgba(220,38,38,0.22)'  };
}

function MiniBar({ label, score, color }: { label: string; score: number; color: string }) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className="text-[11px] text-dark/45 shrink-0 w-[88px] truncate">{label}</span>
      <div className="flex-1 h-1.5 rounded-full bg-border overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${score}%`, background: color }} />
      </div>
      <span className="text-[11px] font-bold tabular-nums shrink-0 w-6 text-right" style={{ color }}>{score}</span>
    </div>
  );
}

function GaugeScore({ score, label, gradId }: { score: number; label: string; gradId: string }) {
  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const r = 70;
  const circumference = 2 * Math.PI * r;
  const arcSpan = 240;
  const arcLength = (arcSpan / 360) * circumference;
  const filledLength = (score / 100) * arcLength;
  const startRotation = 150;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-[100px] h-[100px] sm:w-[130px] sm:h-[130px]">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="w-full h-full">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#f43f5e" />
            </linearGradient>
          </defs>
          <circle cx={cx} cy={cy} r={r} fill="none" strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            className="stroke-border"
            style={{ transform: `rotate(${startRotation}deg)`, transformOrigin: `${cx}px ${cy}px` }}
          />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={`url(#${gradId})`} strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${filledLength} ${circumference}`}
            style={{ transform: `rotate(${startRotation}deg)`, transformOrigin: `${cx}px ${cy}px` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl sm:text-3xl font-black tabular-nums leading-none bg-gradient-to-br from-violet-500 to-rose-500 bg-clip-text text-transparent">
            {score}
          </span>
          <span className="text-[9px] text-dark/35 font-medium mt-0.5">/100</span>
        </div>
      </div>
      <p className="text-[10px] font-bold tracking-widest uppercase text-dark/55">{label}</p>
    </div>
  );
}

interface Props {
  result: MatchResult;
  /** Se fornecido, exibe link para ir direto à aba correta */
  onTabChange?: (tab: 'resumo' | 'compatibilidade' | 'melhorar') => void;
}

export function MatchScoreOverview({ result, onTabChange }: Props) {
  const fit = fitLevel(result.overallScore);
  const confidence = result.analysisConfidence ?? null;

  const diagnosisText = result.executiveDiagnosis || result.verdict;

  const keywordsFound = result.scoreBreakdown?.keywordsFound ?? result.skills.matched.length;
  const totalKeywords  = result.scoreBreakdown?.totalKeywords  ?? (result.skills.matched.length + result.skills.missing.length);
  const keywordGapCount = result.keywordGaps?.length ?? result.skills.missing.length;

  const subScores = [
    { label: 'Competências', score: result.skills.score,     color: '#818cf8' },
    { label: 'Experiência',  score: result.experience.score, color: '#f59e0b' },
    { label: 'Obrigatórios', score: result.mustHave.score,   color: '#f43f5e' },
  ];

  return (
    <Card hoverable={false} className="overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-start gap-5 sm:gap-6">

        {/* Gauges */}
        <div className="flex items-center gap-4 sm:gap-5 justify-center sm:justify-start shrink-0">
          <GaugeScore score={result.overallScore} label="Aderência" gradId="gauge-match" />
          <div className="w-px self-stretch bg-border shrink-0" />
          <GaugeScore score={result.atsScore} label="ATS" gradId="gauge-ats" />
        </div>

        <div className="w-px self-stretch bg-border shrink-0 hidden sm:block" />

        {/* Right: badge + diagnosis + sub-scores + keywords */}
        <div className="flex-1 min-w-0 space-y-3">

          {/* Badge + confidence */}
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-[11px] font-black uppercase tracking-wide px-2.5 py-1 rounded-full border"
              style={{ color: fit.textColor, background: fit.bg, borderColor: fit.border }}
            >
              {fit.label}
            </span>
            {confidence != null && (
              <span className="text-[11px] text-dark/40 flex items-center gap-1">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 inline-block ${confidence >= 80 ? 'bg-green-400' : confidence >= 60 ? 'bg-amber-400' : 'bg-red-300'}`} />
                Confiança {confidence}/100
              </span>
            )}
          </div>

          {/* Diagnosis (one time only — not repeated in the tab) */}
          {diagnosisText && (
            <p className="text-sm text-dark/75 leading-relaxed border-l-[3px] pl-3 py-0.5"
              style={{ borderColor: fit.textColor + '55' }}>
              {diagnosisText}
            </p>
          )}

          {/* Sub-scores */}
          <div className="space-y-1.5">
            {subScores.map((s) => (
              <MiniBar key={s.label} label={s.label} score={s.score} color={s.color} />
            ))}
          </div>

          {/* Keywords + guide CTA */}
          <div className="flex items-center gap-2 flex-wrap pt-0.5">
            {totalKeywords > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-green-50 border border-green-200 text-green-700">
                ✓ {keywordsFound} keyword{keywordsFound !== 1 ? 's' : ''}
              </span>
            )}
            {keywordGapCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-600">
                ✗ {keywordGapCount} faltando
              </span>
            )}
            {onTabChange && keywordGapCount > 0 && (
              <button
                type="button"
                onClick={() => onTabChange('melhorar')}
                className="text-[11px] font-bold text-accent hover:underline transition-colors ml-auto"
              >
                Ver como melhorar →
              </button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
