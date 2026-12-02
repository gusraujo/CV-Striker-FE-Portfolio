'use client';

import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { ApiError, getMatchResume, getMatchById, updateMatchResume, updateMatchImprovedResume, improveResume, translateResume, organizeResumeSkills } from '@/lib/api';
import { ResumeVariant, ResumeVariantData, MatchRecordResponse, ResumeLanguage, RESUME_LANGUAGE_LABELS } from '@/lib/types';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { GradientText } from '@/components/shared/GradientText';
import { CvPreviewEditable } from '@/components/cv/CvPreviewEditable';
import { getSafeErrorMessage } from '@/lib/error-messages';
import {
  TemplateId,
  ColorTheme,
  SectionVisibility,
  DEFAULT_SECTIONS,
  COLOR_THEMES,
  generateCvHtml,
} from '@/lib/cvBuilder';
import { autoGroupSkills, flattenGroups, splitTechnicalSoft, type SkillGroup } from '@/lib/skill-grouping';
import Link from 'next/link';
import { SkillGroupEditor } from '@/components/dashboard/curriculos/SkillGroupEditor';
import { Icon } from '@/components/shared/Icon';

// A4 at 96 dpi
const A4_W = 794;
const A4_H = 1123;
const MIN_ZOOM = 10;
const MAX_ZOOM = 200;

function clampZoom(value: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, value));
}

type MobileTab = 'config' | 'preview' | 'analysis';
type ContentTab = 'original' | 'improved' | 'translated';

const SECTION_LABELS: { key: keyof SectionVisibility; label: string }[] = [
  { key: 'summary',        label: 'Resumo' },
  { key: 'skills',         label: 'Competências' },
  { key: 'experience',     label: 'Experiências' },
  { key: 'education',      label: 'Formação' },
  { key: 'projects',       label: 'Projetos' },
  { key: 'certifications', label: 'Certificações' },
  { key: 'languages',      label: 'Idiomas' },
];

const TEMPLATE_PILLS: { id: TemplateId; label: string }[] = [
  { id: 'ats',       label: 'ATS' },
  { id: 'classic',   label: 'Clássico' },
  { id: 'modern',    label: 'Modern' },
  { id: 'minimal',   label: 'Minimal' },
  { id: 'tech',      label: 'Tech' },
  { id: 'executive', label: 'Executivo' },
  { id: 'europass',  label: 'Europass' },
];

// ── Analysis helpers ──────────────────────────────────────────────────────────

function scoreColor(n: number): string {
  if (n >= 80) return '#16a34a';
  if (n >= 60) return '#d97706';
  return '#dc2626';
}

function fitLevel(verdict: string | undefined): { label: string; textColor: string; bg: string } {
  if (!verdict) return { label: '—', textColor: '#6b7280', bg: '#f3f4f6' };
  const v = verdict.toLowerCase();
  if (v.includes('excelente') || v.includes('excellent')) return { label: 'Aderência excelente', textColor: '#15803d', bg: '#dcfce7' };
  if (v.includes('forte') || v.includes('strong'))     return { label: 'Aderência forte',     textColor: '#16a34a', bg: '#f0fdf4' };
  if (v.includes('moderado') || v.includes('moderate'))  return { label: 'Aderência moderada',  textColor: '#b45309', bg: '#fef3c7' };
  return                               { label: 'Aderência fraca',    textColor: '#dc2626', bg: '#fee2e2' };
}

function ScoreBar({ label, score }: { label: string; score: number }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-xs font-semibold text-dark/70">{label}</span>
        <span className="text-xs font-black tabular-nums text-accent">{score}</span>
      </div>
      <div className="w-full h-1.5 rounded-full overflow-hidden bg-border">
        <div
          className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-accent/40 to-accent"
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

function SidebarGauge({ score, label, gradId }: { score: number; label: string; gradId: string }) {
  const size = 110;
  const cx = size / 2;
  const cy = size / 2;
  const r = 42;
  const circumference = 2 * Math.PI * r;
  const arcSpan = 240;
  const arcLength = (arcSpan / 360) * circumference;
  const filledLength = (score / 100) * arcLength;
  const startRotation = 150;

  return (
    <div className="flex flex-col items-center gap-1 flex-1">
      <div className="relative">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <defs>
            <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#f43f5e" />
            </linearGradient>
          </defs>
          <circle cx={cx} cy={cy} r={r} fill="none" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            className="stroke-border"
            style={{ transform: `rotate(${startRotation}deg)`, transformOrigin: `${cx}px ${cy}px` }}
          />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={`url(#${gradId})`} strokeWidth="6" strokeLinecap="round"
            strokeDasharray={`${filledLength} ${circumference}`}
            style={{ transform: `rotate(${startRotation}deg)`, transformOrigin: `${cx}px ${cy}px` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black tabular-nums leading-none bg-gradient-to-br from-violet-500 to-rose-500 bg-clip-text text-transparent">
            {score}
          </span>
          <span className="text-[10px] text-dark/35 font-medium">/100</span>
        </div>
      </div>
      <p className="text-xs font-bold tracking-widest uppercase text-dark/60">{label}</p>
    </div>
  );
}

const cvSuggestionTagConfig: Record<string, { label: string; bg: string; text: string; border: string; grad: string }> = {
  HABILIDADE:  { label: 'Habilidade',   bg: 'bg-violet-50',  text: 'text-violet-600',  border: 'border-violet-200',  grad: 'from-violet-400 to-violet-600' },
  EXPERIENCIA: { label: 'Experiência',  bg: 'bg-amber-50',   text: 'text-amber-600',   border: 'border-amber-200',   grad: 'from-amber-400 to-orange-500' },
  FORMATO:     { label: 'Formato',      bg: 'bg-sky-50',     text: 'text-sky-600',     border: 'border-sky-200',     grad: 'from-sky-400 to-blue-500' },
  CERTIFICACAO:{ label: 'Certificação', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', grad: 'from-emerald-400 to-teal-500' },
  IDIOMA:      { label: 'Idioma',       bg: 'bg-blue-50',    text: 'text-blue-600',    border: 'border-blue-200',    grad: 'from-blue-400 to-indigo-500' },
};

function CompactSuggestionItem({ suggestion }: { suggestion: string }) {
  const tagMatch = suggestion.match(/^\[(HABILIDADE|EXPERIÊNCIA|EXPERIENCIA|FORMATO|CERTIFICAÇÃO|CERTIFICACAO|IDIOMA)\]\s*/i);
  const rawTag = tagMatch ? tagMatch[1].toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : null;
  const text = tagMatch ? suggestion.slice(tagMatch[0].length) : suggestion;
  const cfg = rawTag ? cvSuggestionTagConfig[rawTag] : null;

  return (
    <div className="flex flex-col gap-2 p-3 bg-surface border border-border/60 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
      {cfg && (
        <span className={`text-[11px] font-semibold tracking-wide uppercase px-2.5 py-0.5 rounded-full border self-start ${cfg.bg} ${cfg.text} ${cfg.border}`}>
          {cfg.label}
        </span>
      )}
      <p className="text-xs text-dark/75 leading-relaxed">{text}</p>
    </div>
  );
}

function AnalysisContent({ result, idSuffix }: { result: MatchRecordResponse['result']; idSuffix: string }) {
  const fit = fitLevel(result.verdict);
  const confidence = result.analysisConfidence ?? null;

  return (
    <div className="space-y-4">
      {/* Scores */}
      <div className="flex items-start justify-center gap-4">
        <SidebarGauge score={result.overallScore} label="Aderência" gradId={`cv-gauge-match-${idSuffix}`} />
        <div className="w-px self-stretch bg-border shrink-0 my-2" />
        <SidebarGauge score={result.atsScore} label="ATS" gradId={`cv-gauge-ats-${idSuffix}`} />
      </div>

      {/* Confidence */}
      {confidence != null && (
        <div className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${confidence >= 80 ? 'bg-green-400' : confidence >= 60 ? 'bg-amber-400' : 'bg-red-300'}`} />
          <span className="text-[11px] text-dark/35">Confiança da análise</span>
          <span className="text-[11px] font-semibold tabular-nums text-dark/40 ml-auto">{confidence}/100</span>
        </div>
      )}

      {/* Verdict */}
      {result.verdict && (
        <div className="flex flex-col gap-1.5 border-l-[3px] pl-3 py-1" style={{ borderColor: fit.textColor }}>
          <span className="text-[11px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full self-start" style={{ color: fit.textColor, background: fit.textColor + '18' }}>
            {fit.label}
          </span>
          <p className="text-xs leading-relaxed text-dark/70">{result.verdict}</p>
        </div>
      )}

      {/* Blocking reasons */}
      {(result.blockingReasons ?? []).length > 0 && (
        <div>
          <p className="text-[11px] font-bold text-danger uppercase tracking-wider mb-2">Bloqueantes</p>
          <div className="flex flex-wrap gap-1.5">
            {(result.blockingReasons ?? []).map((r, i) => (
              <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 font-medium">{r}</span>
            ))}
          </div>
        </div>
      )}

      {/* Keyword gaps */}
      {(result.keywordGaps?.length ?? 0) > 0 && (
        <div>
          <p className="text-[11px] font-bold text-dark/50 uppercase tracking-wider mb-2">
            Palavras-chave faltando
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-danger/10 text-danger">{result.keywordGaps!.length}</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {result.keywordGaps!.slice(0, 12).map((kw, i) => (
              <span key={i} className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-medium"
                style={{ background: 'rgba(190,50,65,0.06)', color: 'var(--color-dark)', border: '1px solid rgba(190,50,65,0.28)' }}>
                <span className="text-[10px] font-bold leading-none">✗</span>{kw}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Matched keywords */}
      {(result.scoreBreakdown?.matchedKeywords?.length ?? 0) > 0 && (
        <div>
          <p className="text-[11px] font-bold text-dark/50 uppercase tracking-wider mb-2">
            Palavras-chave encontradas
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-green-100 text-green-700">{result.scoreBreakdown!.matchedKeywords.length}</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {result.scoreBreakdown!.matchedKeywords.slice(0, 12).map((kw, i) => (
              <span key={i} className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-medium bg-green-50 text-green-700 border border-green-200">
                <span className="text-[10px] font-bold leading-none">✓</span>{kw}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Category bars */}
      <div className="space-y-3">
        <p className="text-[11px] font-bold text-dark/50 uppercase tracking-wider">Categorias</p>
        <ScoreBar label="Competências" score={result.skills.score} />
        <ScoreBar label="Experiência"  score={result.experience.score} />
        <ScoreBar label="Obrigatórios" score={result.mustHave.score} />
        {result.education.score < 100 && <ScoreBar label="Formação"  score={result.education.score} />}
        {result.languages.score < 100 && <ScoreBar label="Idiomas"   score={result.languages.score} />}
      </div>

      {/* ATS metrics */}
      {(result.parseabilityScore != null || result.completenessScore != null || result.contentQuality != null || result.seniorityMatch != null) && (
        <div className="space-y-3">
          <p className="text-[11px] font-bold text-dark/50 uppercase tracking-wider">Métricas ATS</p>
          {result.parseabilityScore != null   && <ScoreBar label="Legibilidade ATS"   score={result.parseabilityScore} />}
          {result.completenessScore != null   && <ScoreBar label="Completude"         score={result.completenessScore} />}
          {result.contentQuality != null      && <ScoreBar label="Qualidade"          score={result.contentQuality.score} />}
          {result.seniorityMatch != null      && <ScoreBar label="Senioridade"        score={result.seniorityMatch.score} />}
        </div>
      )}

      {/* Content quality chips */}
      {result.contentQuality != null && (
        <div className="space-y-2">
          <p className="text-[11px] font-bold text-dark/50 uppercase tracking-wider">Qualidade do currículo</p>
          <div className="flex flex-wrap gap-1.5">
            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${result.contentQuality.hasQuantifiedAchievements ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
              {result.contentQuality.hasQuantifiedAchievements ? '✓' : '✗'} Conquistas com números
            </span>
            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${result.contentQuality.usesActionVerbs ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
              {result.contentQuality.usesActionVerbs ? '✓' : '✗'} Verbos de ação
            </span>
          </div>
        </div>
      )}

      {/* Seniority match */}
      {result.seniorityMatch != null && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-dark/50 uppercase tracking-wider">Senioridade</p>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-black tabular-nums text-dark">{result.seniorityMatch.estimatedYears}</span>
            <span className="text-dark/40">anos estimados</span>
            <span className="text-dark/20 mx-0.5">/</span>
            <span className="font-black tabular-nums text-dark/50">{result.seniorityMatch.requiredYears}</span>
            <span className="text-dark/40">exigidos</span>
          </div>
          <span className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full border ${result.seniorityMatch.level === 'Abaixo do esperado' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-green-50 text-green-700 border-green-200'}`}>
            {result.seniorityMatch.level === 'Acima do esperado' ? '▲ ' : result.seniorityMatch.level === 'Abaixo do esperado' ? '▼ ' : '✓ '}
            {result.seniorityMatch.level}
          </span>
        </div>
      )}

      {/* Fatores eliminatórios */}
      {result.dealBreakers.length > 0 && (
        <div>
          <p className="text-[11px] font-black text-danger uppercase tracking-wider mb-2">Fatores eliminatórios</p>
          <div className="flex flex-wrap gap-1.5">
            {result.dealBreakers.map((d, i) => (
              <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-border text-dark/70 font-medium">{d}</span>
            ))}
          </div>
        </div>
      )}

      {/* Improvement opportunities */}
      {(result.improvementOpportunities?.length ?? 0) > 0 && (
        <div>
          <p className="text-[11px] font-bold text-dark/50 uppercase tracking-wider mb-2">Como melhorar</p>
          <div className="flex flex-col gap-1.5">
            {result.improvementOpportunities!.slice(0, 5).map((op, i) => (
              <div key={i} className={`px-3 py-2 rounded-xl border border-l-4 border-border/50 bg-surface ${op.impact === 'ALTA' ? 'border-l-red-400' : op.impact === 'MEDIA' ? 'border-l-amber-400' : 'border-l-blue-300'}`}>
                <p className="text-xs text-dark/75 leading-snug">{op.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Suggestions */}
      {result.suggestions.length > 0 && (
        <div>
          <p className="text-[11px] font-bold text-dark/50 uppercase tracking-wider mb-2">Sugestões</p>
          <div className="flex flex-col gap-2">
            {result.suggestions.map((s, i) => (
              <CompactSuggestionItem key={i} suggestion={s} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function CvBuilderPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const autoStartImprove = searchParams.get('autostart') === '1';
  const urlTab = searchParams.get('tab') as ContentTab | null;
  const urlLang = searchParams.get('lang') as ResumeLanguage | null;
  const [isExiting, setIsExiting] = useState(false);

  const handleBack = () => {
    setIsExiting(true);
    setTimeout(() => router.back(), 210);
  };

  const [resume, setResume] = useState<ResumeVariant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Popup shown after rewrite navigation
  const [rewriteSummary, setRewriteSummary] = useState<string[] | null>(null);
  const [rewriteClosing, setRewriteClosing] = useState(false);
  useEffect(() => {
    const raw = sessionStorage.getItem('rewrite-summary');
    if (raw) {
      try { setRewriteSummary(JSON.parse(raw)); } catch { /* ignore */ }
      sessionStorage.removeItem('rewrite-summary');
    }
  }, []);
  const closeRewritePopup = useCallback(() => {
    setRewriteClosing(true);
    setTimeout(() => { setRewriteSummary(null); setRewriteClosing(false); }, 320);
  }, []);

  const [template, setTemplate] = useState<TemplateId>('ats');
  const [color, setColor] = useState<ColorTheme>(COLOR_THEMES[0]);
  const [sections, setSections] = useState<SectionVisibility>(DEFAULT_SECTIONS);
  const [zoom, setZoom] = useState(() => {
    if (typeof window === 'undefined') return 100;
    const availableW = window.innerWidth - 16;
    return clampZoom(Math.max(30, Math.min(100, Math.floor((availableW / A4_W) * 100))));
  });
  const zoomRef = useRef(zoom);
  const [isPinching, setIsPinching] = useState(false);
  const cvScrollRef = useRef<HTMLDivElement | null>(null);
  const pinchStateRef = useRef<{
    distance: number;
    zoom: number;
    centerX: number;
    centerY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);
  const panStateRef = useRef<{
    x: number;
    y: number;
    scrollLeft: number;
    scrollTop: number;
    dragging: boolean;
  } | null>(null);
  const safariGestureZoomRef = useRef<number | null>(null);
  const pinchHintShownRef = useRef(false);
  const [showPinchHint, setShowPinchHint] = useState(false);
  const cvRoRef = useRef<ResizeObserver | null>(null);
  const [cvNaturalH, setCvNaturalH] = useState(A4_H);
  const cvCallbackRef = (el: HTMLDivElement | null) => {
    if (cvRoRef.current) { cvRoRef.current.disconnect(); cvRoRef.current = null; }
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setCvNaturalH(Math.max(A4_H, entry.contentRect.height));
    });
    ro.observe(el);
    cvRoRef.current = ro;
  };
  const [mobileTab, setMobileTab] = useState<MobileTab>('preview');
  const [editMode, setEditMode] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(true);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  const fitMobilePreviewToWidth = useCallback(() => {
    const el = cvScrollRef.current;
    if (!el) return;

    const availableW = Math.max(240, el.clientWidth - 40);
    const fitZoom = Math.floor((availableW / A4_W) * 100);
    const nextZoom = clampZoom(Math.min(100, Math.max(30, fitZoom)));
    setZoom(nextZoom);

    window.setTimeout(() => {
      el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
    }, 40);
  }, []);

  const [matchRecord, setMatchRecord] = useState<MatchRecordResponse | null>(null);
  const [improving, setImproving] = useState(false);
  const [improveError, setImproveError] = useState<string | null>(null);
  const autoImproveTriggeredRef = useRef(false);
  const [showImproveSummary, setShowImproveSummary] = useState(false);

  // Lê tradução do localStorage na inicialização (síncrono → sem flash de "Original")
  const storedLangOnMount = typeof window !== 'undefined'
    ? window.localStorage.getItem(`cvstriker:translation:${matchId}`) as 'EN' | 'ES' | null
    : null;
  const initLang = (urlLang === 'EN' || urlLang === 'ES') ? urlLang
    : (storedLangOnMount === 'EN' || storedLangOnMount === 'ES') ? storedLangOnMount
    : null;

  // Content tab (original vs improved vs translated)
  const [activeTab, setActiveTab] = useState<ContentTab>(() => {
    if (urlTab === 'improved') return 'improved';
    if (urlTab === 'translated') return 'translated';
    // Auto-switch para traduzido se existe tradução salva e o usuário não escolheu aba via URL
    if (!urlTab && initLang) return 'translated';
    return 'original';
  });

  // Track pill animation init (only animate after first interaction)
  const [tabPillAnimated, setTabPillAnimated] = useState(false);
  const [, setTemplatePillAnimated] = useState(false);
  // Local improved data state (overrides resume.improvedData once fetched)
  const [improvedData, setImprovedData] = useState<ResumeVariantData | null>(null);
  const [improvedLoaded, setImprovedLoaded] = useState(false);

  const [translatedData, setTranslatedData] = useState<ResumeVariant | null>(null);
  const [translatedLang] = useState<'EN' | 'ES' | null>(initLang);
  const [translatedLoaded, setTranslatedLoaded] = useState(false);
  const [loadingTranslated, setLoadingTranslated] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);

  // Persist whenever a translation language is set
  useEffect(() => {
    if (!translatedLang) return;
    window.localStorage.setItem(`cvstriker:translation:${matchId}`, translatedLang);
  }, [translatedLang, matchId]);

  // Save state
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    console.log('[cv-builder] fetching resume for matchId:', matchId);
    getMatchResume(matchId)
      .then((r) => {
        console.log('[cv-builder] resume loaded:', { id: r.id, personalInfo: r.personalInfo, skillsCount: r.skills?.technical?.length });
        setResume(r);
        if (r.improvedData) {
          setImprovedData(r.improvedData);
          setImprovedLoaded(true);
        }
      })
      .catch((err) => {
        console.error('[cv-builder] error loading resume:', err);
      setError(getSafeErrorMessage(err, 'Não foi possível carregar o currículo.'));
      })
      .finally(() => setLoading(false));

    getMatchById(matchId)
      .then((r) => setMatchRecord(r))
      .catch(() => {});
  }, [matchId]);


  const handleSave = async () => {
    if (!resume) return;
    if (activeTab === 'translated') return;
    setSaving(true);
    setSaveError(null);
    try {
      if (activeTab === 'improved' && improvedData) {
        await updateMatchImprovedResume(matchId, {
          summary: improvedData.summary,
          skills: improvedData.skills,
          experiences: improvedData.experiences,
          education: improvedData.education,
          certifications: improvedData.certifications,
          awards: improvedData.awards,
          languages: improvedData.languages,
          projects: improvedData.projects,
        });
      } else {
        await updateMatchResume(matchId, {
          summary: resume.summary,
          skills: resume.skills,
          experiences: resume.experiences,
          education: resume.education,
          certifications: resume.certifications,
          awards: resume.awards,
          languages: resume.languages,
          projects: resume.projects,
        });
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setSaveError('Erro ao salvar');
      setTimeout(() => setSaveError(null), 4000);
    } finally {
      setSaving(false);
    }
  };

  const handleImprove = useCallback(async () => {
    setImproving(true);
    setImproveError(null);
    setImprovedLoaded(false);
    setShowImproveSummary(false);
    try {
      const improved = await improveResume(matchId);
      setResume(improved);
      if (improved.improvedData) {
        setImprovedData(improved.improvedData);
      }
      setImprovedLoaded(true);
      setShowImproveSummary(true);
      setMobileTab('preview');
    } catch (err) {
      setImproveError(
        err instanceof ApiError && err.reason === 'MONTHLY_RESUME_AI_LIMIT_REACHED'
          ? 'Você atingiu seu limite mensal de melhorias com IA. Veja seu uso em Plano.'
          : 'Erro ao gerar. Tente novamente.',
      );
      setTimeout(() => setImproveError(null), 4000);
    } finally {
      setImproving(false);
    }
  }, [matchId]);

  useEffect(() => {
    if (!autoStartImprove) return;
    // Espera o load inicial resolver: sem isso, o effect roda antes de getMatchResume
    // e dispara uma regeração (que consome cota) mesmo quando já existe melhoria em cache.
    if (loading) return;
    if (activeTab !== 'improved') return;
    if (autoImproveTriggeredRef.current) return;
    if (improving || improvedLoaded) return;
    // Melhoria já gerada antes → mostra o cache, nunca regenera automaticamente.
    if (improvedData) return;

    autoImproveTriggeredRef.current = true;
    setMobileTab('preview');
    handleImprove();
  }, [loading, activeTab, autoStartImprove, handleImprove, improvedLoaded, improving, improvedData]);

  // Auto-fetch cached translation on tab entry (regenerate=false = sem custo de crédito)
  useEffect(() => {
    if (activeTab !== 'translated') return;
    if (!translatedLang) return;
    if (translatedLoaded || loadingTranslated) return;

    setLoadingTranslated(true);
    setTranslateError(null);
    translateResume(matchId, translatedLang as 'EN' | 'ES', false)
      .then((r) => {
        setTranslatedData(r);
        setTranslatedLoaded(true);
      })
      .catch((err) => {
        setTranslateError(getSafeErrorMessage(err, 'Não foi possível carregar a tradução.'));
      })
      .finally(() => setLoadingTranslated(false));
  }, [activeTab, matchId, translatedLang, translatedLoaded, loadingTranslated]);

  useEffect(() => {
    if (mobileTab !== 'preview') return;
    fitMobilePreviewToWidth();

    const el = cvScrollRef.current;
    const resizeObserver = el ? new ResizeObserver(fitMobilePreviewToWidth) : null;
    if (el) resizeObserver?.observe(el);
    window.addEventListener('resize', fitMobilePreviewToWidth);
    window.addEventListener('orientationchange', fitMobilePreviewToWidth);

    if (!pinchHintShownRef.current) {
      pinchHintShownRef.current = true;
      setShowPinchHint(true);
      const t = setTimeout(() => setShowPinchHint(false), 2200);
      return () => {
        clearTimeout(t);
        resizeObserver?.disconnect();
        window.removeEventListener('resize', fitMobilePreviewToWidth);
        window.removeEventListener('orientationchange', fitMobilePreviewToWidth);
      };
    }

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', fitMobilePreviewToWidth);
      window.removeEventListener('orientationchange', fitMobilePreviewToWidth);
    };
  }, [fitMobilePreviewToWidth, mobileTab]);

  // Pinch-to-zoom on mobile CV preview
  useEffect(() => {
    if (mobileTab !== 'preview') return;
    const el = cvScrollRef.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        setIsPinching(true);
        setShowPinchHint(false);
        panStateRef.current = null;
        const rect = el.getBoundingClientRect();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchStateRef.current = {
          distance: Math.hypot(dx, dy),
          zoom: zoomRef.current,
          centerX: (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left,
          centerY: (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top,
          scrollLeft: el.scrollLeft,
          scrollTop: el.scrollTop,
        };
      } else if (e.touches.length === 1) {
        panStateRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          scrollLeft: el.scrollLeft,
          scrollTop: el.scrollTop,
          dragging: false,
        };
      } else {
        pinchStateRef.current = null;
        panStateRef.current = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStateRef.current) {
        e.preventDefault();
        const state = pinchStateRef.current;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const nextZoom = clampZoom(Math.max(30, state.zoom * (dist / state.distance)));
        const previousScale = state.zoom / 100;
        const nextScale = nextZoom / 100;
        const contentX = (state.scrollLeft + state.centerX) / previousScale;
        const contentY = (state.scrollTop + state.centerY) / previousScale;

        setZoom(nextZoom);
        requestAnimationFrame(() => {
          el.scrollLeft = Math.max(0, contentX * nextScale - state.centerX);
          el.scrollTop = Math.max(0, contentY * nextScale - state.centerY);
        });
        return;
      }

      if (e.touches.length === 1 && panStateRef.current && !pinchStateRef.current) {
        const state = panStateRef.current;
        const dx = e.touches[0].clientX - state.x;
        const dy = e.touches[0].clientY - state.y;
        const horizontalIntent = Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.15;

        if (!state.dragging && !horizontalIntent) return;

        state.dragging = true;
        e.preventDefault();
        el.scrollLeft = state.scrollLeft - dx;
      }
    };

    const onTouchEnd = () => {
      pinchStateRef.current = null;
      panStateRef.current = null;
      setIsPinching(false);
    };

    const onGestureStart = (event: Event) => {
      event.preventDefault();
      setIsPinching(true);
      setShowPinchHint(false);
      safariGestureZoomRef.current = zoomRef.current;
    };

    const onGestureChange = (event: Event) => {
      event.preventDefault();
      const gestureEvent = event as Event & { scale?: number };
      const baseZoom = safariGestureZoomRef.current ?? zoomRef.current;
      const scaleValue = typeof gestureEvent.scale === 'number' ? gestureEvent.scale : 1;
      setZoom(clampZoom(Math.max(30, baseZoom * scaleValue)));
    };

    const onGestureEnd = (event: Event) => {
      event.preventDefault();
      safariGestureZoomRef.current = null;
      setIsPinching(false);
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('gesturestart', onGestureStart, { passive: false });
    el.addEventListener('gesturechange', onGestureChange, { passive: false });
    el.addEventListener('gestureend', onGestureEnd, { passive: false });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('gesturestart', onGestureStart);
      el.removeEventListener('gesturechange', onGestureChange);
      el.removeEventListener('gestureend', onGestureEnd);
    };
  }, [mobileTab]);

  // The resume object used for rendering — original, improved, or translated variant
  const activeResume = useMemo<ResumeVariant | null>(() => {
    if (!resume) return null;
    if (activeTab === 'improved' && improvedData) {
      return { ...resume, ...improvedData };
    }
    if (activeTab === 'translated' && translatedData) {
      // Backend stores translated content in improvedData (same pattern as improve).
      // Fall back to top-level fields if improvedData is absent.
      const content = translatedData.improvedData ?? {
        summary: translatedData.summary,
        skills: translatedData.skills,
        experiences: translatedData.experiences,
        education: translatedData.education,
        certifications: translatedData.certifications,
        awards: translatedData.awards,
        languages: translatedData.languages,
        projects: translatedData.projects,
      };
      return { ...resume, ...content };
    }
    return resume;
  }, [resume, activeTab, improvedData, translatedData]);

  // Editable skill groups — synced per tab; user can rename/reorder categories
  const [editableGroups, setEditableGroups] = useState<SkillGroup[]>([]);
  const lastSyncedTabRef = useRef<ContentTab | null>(null);

  useEffect(() => {
    // Re-initialize groups when switching tabs or when initial data loads for the active tab
    const skills = activeResume?.skills?.technical ?? [];
    if (lastSyncedTabRef.current !== activeTab || (editableGroups.length === 0 && skills.length > 0)) {
      lastSyncedTabRef.current = activeTab;
      setEditableGroups(autoGroupSkills(skills));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, activeResume]);

  const handleGroupsChange = (groups: SkillGroup[]) => {
    setEditableGroups(groups);
    const flatSkills = flattenGroups(groups);
    if (activeTab === 'improved' && improvedData) {
      setImprovedData({ ...improvedData, skills: { ...improvedData.skills, technical: flatSkills } });
    } else if (activeTab !== 'translated') {
      setResume((prev) => prev ? { ...prev, skills: { ...prev.skills, technical: flatSkills } } : prev);
    }
  };

  const [aiOrganizing, setAiOrganizing] = useState(false);
  const handleAiOrganize = useCallback(async () => {
    if (!resume?.id || aiOrganizing) return;
    setAiOrganizing(true);
    try {
      const aiGroups = await organizeResumeSkills(resume.id);
      handleGroupsChange(aiGroups);
    } catch {
      // fallback: agrupamento local por padrões
      const flatSkills = activeResume?.skills?.technical ?? [];
      handleGroupsChange(autoGroupSkills(flatSkills));
    } finally {
      setAiOrganizing(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume?.id, aiOrganizing, activeResume]);

  const handleSplitTechnicalSoft = useCallback(() => {
    handleGroupsChange(splitTechnicalSoft(flattenGroups(editableGroups)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editableGroups]);

  const improvementHighlights = useMemo(() => {
    if (!resume || !improvedData) return [] as string[];

    const originalSkillList = [...(resume.skills?.technical ?? []), ...(resume.skills?.soft ?? [])];
    const improvedSkillList = [...(improvedData.skills?.technical ?? []), ...(improvedData.skills?.soft ?? [])];
    const originalSkills = new Set(
      originalSkillList.map((skill) => skill.trim().toLowerCase()).filter(Boolean),
    );
    const addedSkillsCount = improvedSkillList.filter(
      (skill) => skill.trim() && !originalSkills.has(skill.trim().toLowerCase()),
    ).length;

    const rewrittenExperiencesCount = (improvedData.experiences ?? []).reduce((count, exp, index) => {
      const original = resume.experiences?.[index];
      const originalDescription = (original?.description ?? []).join(' ').trim();
      const improvedDescription = (exp.description ?? []).join(' ').trim();

      if (!improvedDescription) return count;
      return originalDescription !== improvedDescription ? count + 1 : count;
    }, 0);

    const highlights: string[] = [];

    if ((resume.summary ?? '').trim() !== (improvedData.summary ?? '').trim()) {
      highlights.push('Resumo reescrito para refletir melhor os requisitos e o vocabulário da vaga.');
    }

    if (rewrittenExperiencesCount > 0) {
      highlights.push(
        `${rewrittenExperiencesCount} experiência${rewrittenExperiencesCount > 1 ? 's foram ajustadas' : ' foi ajustada'} para destacar entregas mais alinhadas com a posição.`,
      );
    }

    if (addedSkillsCount > 0) {
      highlights.push(
        `${addedSkillsCount} competência${addedSkillsCount > 1 ? 's foram priorizadas' : ' foi priorizada'} na versão com IA para aumentar a aderência ao ATS.`,
      );
    }

    if (highlights.length === 0) {
      highlights.push('A IA reorganizou e refinou o conteúdo para deixar o currículo mais claro e aderente à vaga.');
    }

    return highlights.slice(0, 3);
  }, [resume, improvedData]);

  const html = useMemo(
    () => (activeResume ? generateCvHtml(
      activeResume, template, color, sections, editableGroups,
      activeTab === 'translated' && translatedLang ? translatedLang : 'PT_BR',
    ) : ''),
    [activeResume, template, color, sections, editableGroups, activeTab, translatedLang],
  );

  const handleDownload = () => {
    const win = window.open('', '_blank');
    if (!win) { alert('Popup bloqueado. Permita popups e tente novamente.'); return; }
    win.document.write(html);
    win.document.close();
    try {
      localStorage.setItem('cvstriker:milestone:cv_downloaded', 'true');
    } catch {}
  };

  const toggleSection = (key: keyof SectionVisibility) => {
    setSections((p) => ({ ...p, [key]: !p[key] }));
  };

  if (loading) return <LoadingSpinner message="Carregando currículo..." />;
  if (error) return (
    <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold">{error}</div>
  );
  if (!resume) return null;

  const scale = zoom / 100;
  const scaledW = A4_W * scale;
  const scaledH = cvNaturalH * scale;
  const canEditActiveTab = activeTab !== 'translated';

  console.log('[cv-builder] rendering — activeResume:', !!activeResume, '| activeTab:', activeTab, '| improving:', improving, '| scale:', scale, '| scaledW:', scaledW, '| scaledH:', scaledH);

  return (
    <div className="fixed inset-0 top-16 md:top-0 md:left-64 flex flex-col bg-bg" style={{ zIndex: 20 }}>

      {/* ── Rewrite summary popup ────────────────────────────── */}
      {rewriteSummary && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{
            background: 'rgba(36,22,75,0.35)',
            animation: rewriteClosing
              ? 'backdropOut 0.32s cubic-bezier(0.4,0,0.2,1) forwards'
              : 'backdropIn 0.2s ease both',
          }}
          onClick={closeRewritePopup}
        >
          <style>{`
            @keyframes backdropIn  { from { opacity: 0; } to { opacity: 1; } }
            @keyframes backdropOut { from { opacity: 1; } to { opacity: 0; } }
            @keyframes modalIn  { from { opacity: 0; transform: translateY(12px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
            @keyframes modalOut { 0% { opacity: 1; transform: scale(1) translateY(0); } 40% { transform: scale(0.97) translateY(2px); } 100% { opacity: 0; transform: scale(0.93) translateY(6px); } }
          `}</style>
          <div
            className="relative w-full max-w-sm flex flex-col"
            style={{
              background: 'var(--color-surface)',
              borderRadius: '1rem',
              boxShadow: '0 20px 60px rgba(36,22,75,0.18)',
              border: '1px solid var(--color-border)',
              animation: rewriteClosing
                ? 'modalOut 0.32s cubic-bezier(0.4,0,0.2,1) forwards'
                : 'modalIn 0.22s cubic-bezier(0.16,1,0.3,1) both',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="px-6 pt-5 pb-4 border-b border-border">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: 'var(--color-accent)' }}>
                    Reescrita concluída
                  </p>
                  <h2 className="text-base font-bold text-dark leading-snug">
                    Currículo adaptado pela IA
                  </h2>
                </div>
                <button
                  onClick={closeRewritePopup}
                  className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:text-dark transition-colors"
                  style={{ marginTop: '2px' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-hover)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="px-6 py-4 space-y-2">
              {rewriteSummary.map((c, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <div className="shrink-0 w-4 h-4 rounded-full flex items-center justify-center mt-0.5" style={{ background: 'rgba(107,79,255,0.12)' }}>
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#6b4fff' }}>
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <p className="text-sm text-dark/75 leading-snug">{c}</p>
                </div>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Mobile header */}
      <header className="md:hidden shrink-0 bg-surface border-b border-border flex items-center gap-3 px-4 h-14 z-10">
        <button onClick={handleBack} className="flex items-center gap-1.5 text-sm font-medium text-muted hover:text-accent transition-colors whitespace-nowrap">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
          Voltar
        </button>
        <div className="w-px h-5 bg-border" />
        <span className="text-sm font-bold" style={{ fontFamily: 'var(--font-family-display)' }}>
          <GradientText>Gerador de CV</GradientText>
        </span>
        <div className="flex-1" />
        <button
          onClick={handleDownload}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-xs font-bold"
          style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)' }}
        >
          PDF
        </button>
      </header>

      {/* Body */}
      <div className="flex flex-1 min-h-0">

        {/* ── Sidebar esquerda (desktop) ── */}
        <aside className={`w-72 shrink-0 bg-surface border-r border-border flex-col hidden md:flex min-h-0 overflow-hidden ${isExiting ? 'animate-slide-out-left' : 'animate-slide-in-left'}`}>

          {/* Fixed top: breadcrumb + content tabs + edit mode */}
          {/* min-h-[156px] aligns border-b with main sidebar's logo divider (pt-6 + h-28 + pb-5 = 156px) */}
          <div className="shrink-0 border-b border-border">
            {/* Breadcrumb + title */}
            <div className="flex items-center gap-2 px-4 pt-4 pb-2">
              <button onClick={handleBack} className="flex items-center gap-1.5 text-sm font-medium text-muted hover:text-accent transition-colors whitespace-nowrap">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
                Voltar
              </button>
              <div className="w-px h-4 bg-border" />
              <span className="text-base font-bold truncate" style={{ fontFamily: 'var(--font-family-display)' }}>
                <GradientText>Gerador de CV</GradientText>
              </span>
            </div>

            {/* Original / Com IA [/ Traduzido] — sliding pill */}
            <div className="px-3 pt-2.5 pb-2">
              {(() => {
                const nTabs = translatedLang ? 3 : 2;
                const idx = activeTab === 'translated' ? 2 : activeTab === 'improved' ? 1 : 0;
                return (
                  <div className={`${translatedLang ? 'grid-cols-3' : 'grid-cols-2'} grid bg-surface-muted rounded-xl p-1 relative`}>
                    <div
                      className="absolute top-1 bottom-1 rounded-lg bg-surface shadow-sm pointer-events-none"
                      style={{
                        left: '4px',
                        width: `calc(${100/nTabs}% - ${nTabs === 2 ? 4 : 3}px)`,
                        transform: `translateX(${idx * 100}%)`,
                        transition: tabPillAnimated ? 'transform 260ms cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => { setActiveTab('original'); setTabPillAnimated(true); }}
                      className={`relative z-10 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-200 whitespace-nowrap text-center ${
                        activeTab === 'original' ? 'text-dark' : 'text-muted hover:text-dark'
                      }`}
                    >
                      Original
                    </button>
                    <button
                      type="button"
                      onClick={() => { setActiveTab('improved'); setEditMode(false); setTabPillAnimated(true); }}
                      className={`relative z-10 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-200 whitespace-nowrap ${
                        activeTab === 'improved' ? 'text-dark' : 'text-muted hover:text-dark'
                      }`}
                    >
                      <span>✨</span> Com IA
                    </button>
                    {translatedLang && (
                      <button
                        type="button"
                        onClick={() => { setActiveTab('translated'); setEditMode(false); setTabPillAnimated(true); }}
                        className={`relative z-10 flex items-center justify-center gap-1 px-1 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-200 whitespace-nowrap ${
                          activeTab === 'translated' ? 'text-dark' : 'text-muted hover:text-dark'
                        }`}
                      >
                        🌐 {RESUME_LANGUAGE_LABELS[translatedLang]}
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>

          </div>

          {/* Scrollable content */}
          <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none">

            {/* Edit mode */}
            <div className="px-3 pt-3 pb-1">
              <button
                onClick={() => { if (canEditActiveTab) setEditMode((v) => !v); }}
                disabled={!canEditActiveTab}
                className={`w-full relative flex items-center gap-3 px-4 py-2.5 rounded-xl border-2 transition-all duration-200 text-left ${
                  editMode
                    ? 'border-transparent text-white shadow-sm'
                    : 'border-dashed border-border text-muted hover:border-accent/50 hover:text-dark disabled:opacity-50 disabled:hover:border-border disabled:hover:text-muted'
                }`}
                style={editMode ? { background: 'linear-gradient(135deg, var(--color-accent), #a855f7)' } : {}}
              >
                {editMode && (
                  <span className="absolute rounded-lg border-2 border-dashed border-white/50 pointer-events-none" style={{ inset: '1px' }} />
                )}
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                  {!editMode && (
                    <defs>
                      <linearGradient id="editIconGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="var(--color-accent)" />
                        <stop offset="100%" stopColor="#a855f7" />
                      </linearGradient>
                    </defs>
                  )}
                  <path d="M12 22h6a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v10" stroke={editMode ? 'white' : 'url(#editIconGrad)'} />
                  <path d="M14 2v4a2 2 0 0 0 2 2h4" stroke={editMode ? 'white' : 'url(#editIconGrad)'} />
                  <path d="M10.4 12.6a2 2 0 1 1 3 3L8 21l-4 1 1-4z" stroke={editMode ? 'white' : 'url(#editIconGrad)'} />
                </svg>
                <div className="min-w-0">
                  <p className={`text-xs font-bold leading-tight ${editMode ? 'text-white' : 'text-dark'}`}>
                    {!canEditActiveTab ? 'Somente leitura' : editMode ? 'Modo edição ativo' : 'Editar conteúdo'}
                  </p>
                  <p className={`text-[10px] mt-0.5 leading-tight ${editMode ? 'text-white/75' : 'text-muted'}`}>
                    {!canEditActiveTab ? 'A versão traduzida não pode ser editada' : editMode ? 'Clique em qualquer campo' : 'Ative para editar os campos'}
                  </p>
                </div>
              </button>
            </div>

            {/* Template */}
            <div className="px-3 pt-3 pb-2.5">
              <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">Template</p>
              <div className="flex flex-wrap gap-1.5">
                {TEMPLATE_PILLS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { setTemplate(t.id); setTemplatePillAnimated(true); }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors duration-150 ${
                      template === t.id
                        ? 'bg-accent text-white'
                        : 'bg-surface-muted text-muted hover:text-dark'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Aparência — sempre visível */}
            <div className="px-3 py-2.5">
              <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2.5">Aparência</p>
              <div className="bg-surface-muted rounded-xl px-3 py-2.5 flex items-center justify-between">
                {COLOR_THEMES.map((c) => (
                  <button
                    key={c.id} onClick={() => setColor(c)} title={c.name}
                    className="w-6 h-6 rounded-full transition-all duration-150 shrink-0"
                    style={{
                      background: c.accent,
                      opacity: color.id === c.id ? 1 : 0.55,
                      transform: color.id === c.id ? 'scale(1.18)' : 'scale(1)',
                      boxShadow: color.id === c.id ? `0 0 0 2px white, 0 0 0 3.5px ${c.accent}` : 'none',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Seções */}
            <div className="px-3 py-2.5">
              <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">Seções</p>
              <div className="grid grid-cols-2 gap-1.5">
                {SECTION_LABELS.map(({ key, label }) => (
                  <button
                    key={key}
                    onClick={() => toggleSection(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-center transition-colors duration-150 ${
                      sections[key]
                        ? 'bg-accent text-white'
                        : 'bg-surface-muted text-muted hover:text-dark'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-3 py-2.5">
              <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">
                Competências
                {!sections.skills && (
                  <span className="ml-1.5 text-warning font-semibold normal-case tracking-normal">(seção oculta)</span>
                )}
              </p>
              {editMode ? (
                <div className="space-y-2">
                  {/* Presets visíveis */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={handleSplitTechnicalSoft}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-muted px-3 py-2 text-xs font-semibold text-dark hover:border-accent/40 hover:bg-accent/5 hover:text-accent transition-colors"
                    >
                      <Icon name="Tag" size={12} />
                      Técnicas / Soft
                    </button>
                    <button
                      type="button"
                      onClick={handleAiOrganize}
                      disabled={aiOrganizing}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-muted px-3 py-2 text-xs font-semibold text-dark hover:border-accent/40 hover:bg-accent/5 hover:text-accent transition-colors disabled:opacity-50"
                    >
                      <Icon name={aiOrganizing ? 'Loader2' : 'Sparkles'} size={12} className={aiOrganizing ? 'animate-spin' : undefined} />
                      {aiOrganizing ? 'Organizando...' : 'Por domínio'}
                    </button>
                  </div>
                  <SkillGroupEditor
                    groups={editableGroups}
                    onChange={handleGroupsChange}
                    onAiOrganize={handleAiOrganize}
                    aiOrganizing={aiOrganizing}
                  />
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {editableGroups.filter(g => g.skills.length > 0).map(g => (
                    <span key={g.id} className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-muted px-2.5 py-1 text-[11px] font-semibold text-dark/60">
                      {g.name}
                      <span className="text-dark/35">{g.skills.length}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Idioma */}
            <div className="px-3 py-2.5">
              <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">Idioma</p>
              <Link
                href="/dashboard/biblioteca"
                className="flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
              >
                <Icon name="Globe" size={14} strokeWidth={2.2} />
                Criar versão traduzida na Biblioteca →
              </Link>
            </div>

            {/* Análise de vaga — collapsible, após seções */}
            <div>
              <button
                onClick={() => setShowAnalysis((v) => !v)}
                className="w-full flex items-center justify-between px-3 py-2 hover:bg-surface-muted transition-colors rounded-lg"
              >
                <p className="text-xs font-bold text-dark/60 uppercase tracking-wider">Análise da Vaga</p>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                  className={`text-dark/40 transition-transform duration-200 ${showAnalysis ? 'rotate-180' : ''}`}
                >
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>

              {showAnalysis && (
                <div className="px-4 pb-4">
                  {!matchRecord ? (
                    <p className="text-xs text-muted pt-3">Carregando análise...</p>
                  ) : (
                    <AnalysisContent result={matchRecord.result} idSuffix="desktop" />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Fixed bottom — zoom + actions */}
          <div className="shrink-0 border-t border-border">
            {/* Zoom */}
            <div className="flex items-center gap-2 px-3 py-2.5">
              <span className="text-[10px] font-bold text-dark/40 uppercase tracking-wider shrink-0">Zoom</span>
              <input
                type="range" min={30} max={200} value={Math.round(zoom)}
                onChange={(e) => setZoom(clampZoom(Number(e.target.value)))}
                className="flex-1 min-w-0 cursor-pointer"
                style={{ accentColor: 'var(--color-accent)' }}
                aria-label="Zoom"
              />
              <span className="text-xs font-bold text-dark/50 tabular-nums w-10 text-right shrink-0">{Math.round(zoom)}%</span>
            </div>

            {/* Download + Save */}
            <div className="flex gap-2 px-3 py-3">
              <button
                onClick={handleDownload}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-white text-xs font-bold transition-all hover:opacity-90 hover:-translate-y-px"
                style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)', boxShadow: '0 2px 10px rgba(107,79,255,0.3)' }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                Baixar PDF
              </button>
              <button
                type="button" onClick={handleSave} disabled={saving || activeTab === 'translated'}
                title={activeTab === 'translated' ? 'Versão traduzida é somente leitura' : undefined}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-40 ${saved ? 'bg-success/10 text-success border border-success/20' : 'btn-primary text-white hover:opacity-90'}`}
              >
                {saving ? 'Salvando...' : saved ? '✓ Salvo!' : activeTab === 'translated' ? 'PDF apenas' : 'Salvar'}
              </button>
            </div>
            {saveError && <p className="text-xs text-danger font-semibold px-3 pb-2">{saveError}</p>}
          </div>
        </aside>

        {/* ── Preview area ── */}
        <main
          className={['relative flex-1 min-h-0 flex-col', mobileTab === 'preview' ? 'flex' : 'hidden md:flex'].join(' ')}
          style={{
            background: 'var(--color-bg)',
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(107,79,255,0.12) 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        >
          {/* Zoom bar — mobile only */}
          <div className="md:hidden sticky top-0 z-10 w-full flex flex-col bg-white/95 backdrop-blur-sm border-b border-black/10">
            {/* Original / IA [/ Traduzido] toggle row */}
            <div className="flex items-center gap-2 px-4 pt-2 pb-1">
              {(() => {
                const nTabs = translatedLang ? 3 : 2;
                const idx = activeTab === 'translated' ? 2 : activeTab === 'improved' ? 1 : 0;
                return (
                  <div className={`${translatedLang ? 'grid-cols-3' : 'grid-cols-2'} grid bg-surface-muted rounded-xl p-0.5 relative flex-1`}>
                    <div
                      className="absolute top-0.5 bottom-0.5 rounded-lg bg-surface shadow-sm pointer-events-none"
                      style={{
                        left: '2px',
                        width: `calc(${100/nTabs}% - 2px)`,
                        transform: `translateX(${idx * 100}%)`,
                        transition: tabPillAnimated ? 'transform 260ms cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => { setActiveTab('original'); setTabPillAnimated(true); }}
                      className={`relative z-10 py-1 rounded-lg text-xs font-semibold transition-colors duration-200 text-center ${activeTab === 'original' ? 'text-dark' : 'text-muted'}`}
                    >
                      Original
                    </button>
                    <button
                      type="button"
                      onClick={() => { setActiveTab('improved'); setEditMode(false); setTabPillAnimated(true); }}
                      className={`relative z-10 flex items-center justify-center gap-1 py-1 rounded-lg text-xs font-semibold transition-colors duration-200 ${activeTab === 'improved' ? 'text-dark' : 'text-muted'}`}
                    >
                      <span>✨</span> IA
                    </button>
                    {translatedLang && (
                      <button
                        type="button"
                        onClick={() => { setActiveTab('translated'); setEditMode(false); setTabPillAnimated(true); }}
                        className={`relative z-10 flex items-center justify-center gap-1 py-1 rounded-lg text-xs font-semibold transition-colors duration-200 ${activeTab === 'translated' ? 'text-dark' : 'text-muted'}`}
                      >
                        🌐 {translatedLang}
                      </button>
                    )}
                  </div>
                );
              })()}
              {matchRecord && (
                <span className="text-xs font-black tabular-nums px-2 py-0.5 rounded-full bg-white/70 border border-black/10 shrink-0" style={{ color: scoreColor(matchRecord.result.atsScore) }}>
                  {matchRecord.result.atsScore} ATS
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 px-4 pb-2">
              <button
                type="button"
                onClick={() => {
                  if (!canEditActiveTab) return;
                  setEditMode((v) => !v);
                }}
                disabled={!canEditActiveTab}
                className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-black transition-all active:scale-[0.98] disabled:opacity-50 ${
                  editMode
                    ? 'border-transparent text-white shadow-sm'
                    : 'border-accent/25 bg-accent/5 text-accent'
                }`}
                style={editMode ? { background: 'linear-gradient(135deg, var(--color-accent), #a855f7)' } : undefined}
              >
                <Icon name={editMode ? 'Check' : 'PenLine'} size={14} strokeWidth={2.4} />
                {!canEditActiveTab ? 'Somente leitura' : editMode ? 'Editando: toque no texto' : 'Editar currículo'}
              </button>
              {editMode && canEditActiveTab && (
                <button
                  type="button"
                  onClick={() => setEditMode(false)}
                  className="min-h-10 rounded-xl border border-border bg-white px-3 text-xs font-bold text-muted active:scale-[0.98]"
                >
                  Sair
                </button>
              )}
            </div>
          </div>

          {/* Pinch zoom indicator */}
          {isPinching && (
            <div className="md:hidden absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-dark/80 text-white text-sm font-bold px-3 py-1.5 rounded-full backdrop-blur-sm pointer-events-none">
              {Math.round(zoom)}%
            </div>
          )}
          {showPinchHint && !isPinching && (
            <div className="md:hidden absolute top-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100%-2rem)] rounded-full bg-dark/80 px-3 py-1.5 text-center text-xs font-bold text-white shadow-lg backdrop-blur-sm pointer-events-none">
              Arraste com 1 dedo · Use pinça para dar zoom
            </div>
          )}

          {/* Scrollable CV area */}
          <div
            ref={cvScrollRef}
            className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-none overscroll-contain"
            style={{
              WebkitOverflowScrolling: 'touch',
              overscrollBehavior: 'contain',
              touchAction: 'pan-x pan-y pinch-zoom',
            }}
          >
            {activeTab === 'translated' && loadingTranslated && (
              <div className="flex flex-col items-center justify-center h-full gap-4 py-20">
                <div className="h-8 w-8 rounded-full border-4 animate-spin" style={{ borderColor: 'var(--color-accent)', borderTopColor: 'transparent' }} />
                <p className="text-sm text-muted font-medium">Carregando tradução...</p>
              </div>
            )}
            {activeTab === 'translated' && !loadingTranslated && translateError && (
              <div className="flex flex-col items-center justify-center h-full gap-4 py-16">
                <p className="text-sm text-danger font-semibold">{translateError}</p>
              </div>
            )}
            {activeTab === 'improved' && !improvedLoaded && !improving && !improveError && (
              <div className="flex flex-col items-center justify-center h-full gap-5 py-20 text-center px-6">
                <span className="text-5xl">✨</span>
                <div>
                  <p className="text-base font-bold text-dark mb-1">Melhorar currículo com IA</p>
                  <p className="text-sm text-muted max-w-xs">A IA reescreve o resumo e adapta as descrições de experiência com base nos gaps desta vaga — sem alterar empresas, cargos ou datas.</p>
                </div>
                <button type="button" onClick={handleImprove}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-bold text-sm transition-all duration-150 hover:shadow-lg hover:-translate-y-px"
                  style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)', boxShadow: '0 2px 10px rgba(107,79,255,0.35)' }}
                >
                  <span>✨</span> Melhorar agora
                </button>
              </div>
            )}
            {activeTab === 'improved' && !improving && improveError && (
              <div className="flex flex-col items-center justify-center h-full gap-4 py-16">
                <p className="text-sm text-danger font-semibold">{improveError}</p>
                <button type="button" onClick={handleImprove} className="px-4 py-2 rounded-xl text-sm font-bold text-white transition-all hover:shadow-sm" style={{ background: 'var(--color-accent)' }}>
                  Tentar novamente
                </button>
              </div>
            )}
            {(
              activeTab === 'original' ||
              (activeTab === 'improved' && improvedLoaded && activeResume) ||
              (activeTab === 'translated' && translatedLoaded && activeResume)
            ) && !improving && (
              <div
                key={isExiting ? 'exit' : `${activeTab}-${color.id}`}
                className={`${isExiting ? 'animate-slide-out-right' : 'animate-slide-in-right'}`}
                style={{
                  width: `max(${scaledW + 32}px, 100%)`,
                  minHeight: `max(calc(100% + 1px), calc(${scaledH + 144}px + env(safe-area-inset-bottom)))`,
                  padding: '16px 16px calc(7.5rem + env(safe-area-inset-bottom))',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'flex-start',
                }}
              >
                <div style={{
                  width: scaledW, height: scaledH, flexShrink: 0, borderRadius: 4,
                  boxShadow: editMode ? '0 8px 40px rgba(107,79,255,0.25), 0 2px 8px rgba(107,79,255,0.15)' : '0 8px 40px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.08)',
                  outline: editMode ? '2px solid var(--color-accent)' : '2px solid transparent',
                  outlineOffset: 3, position: 'relative', overflow: 'hidden',
                  transition: 'box-shadow 0.2s, outline-color 0.2s',
                }}>
                  <div ref={cvCallbackRef} style={{ width: A4_W, minHeight: A4_H, transform: `scale(${scale})`, transformOrigin: 'top left', background: '#fff', overflow: 'visible' }}>
                    <CvPreviewEditable
                      resume={activeResume ?? resume}
                      template={template}
                      color={color}
                      sections={sections}
                      lang={activeTab === 'translated' && translatedLang ? translatedLang : 'PT_BR'}
                      onChange={(updated) => {
                        if (activeTab === 'improved') {
                          setImprovedData({ summary: updated.summary, skills: updated.skills, experiences: updated.experiences, education: updated.education, certifications: updated.certifications, awards: updated.awards, languages: updated.languages, projects: updated.projects });
                        } else if (activeTab === 'translated') {
                          const { summary, skills, experiences, education, certifications, awards, languages, projects } = updated;
                          setTranslatedData((prev) => prev ? { ...prev, improvedData: { summary, skills, experiences, education, certifications, awards, languages, projects } } : prev);
                        } else {
                          setResume(updated);
                        }
                      }}
                      editMode={activeTab === 'translated' ? false : editMode}
                      skillGroups={editableGroups}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mobile preview actions */}
          <div className="md:hidden absolute inset-x-3 bottom-3 z-20 rounded-2xl border border-black/10 bg-white/95 p-2 shadow-[0_10px_32px_rgba(15,23,42,0.18)] backdrop-blur-sm" style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))' }}>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleDownload}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl text-xs font-black text-white transition-transform active:scale-[0.98]"
                style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)', boxShadow: '0 4px 14px rgba(107,79,255,0.28)' }}
              >
                <Icon name="FileDown" size={15} strokeWidth={2.4} />
                Baixar PDF
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || activeTab === 'translated'}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border text-xs font-black transition-transform active:scale-[0.98] disabled:opacity-50 ${
                  saved
                    ? 'border-success/20 bg-success/10 text-success'
                    : 'border-border bg-surface text-dark'
                }`}
              >
                <Icon name={saving ? 'Loader2' : saved ? 'Check' : 'Save'} size={15} strokeWidth={2.4} className={saving ? 'animate-spin' : undefined} />
                {saving ? 'Salvando...' : saved ? 'Salvo' : activeTab === 'translated' ? 'PDF apenas' : 'Salvar'}
              </button>
            </div>
            {saveError && (
              <div className="mt-2 rounded-xl bg-danger px-3 py-2 text-center text-xs font-semibold text-white shadow-md">
                {saveError}
              </div>
            )}
          </div>
        </main>

        {/* ── Mobile config ── */}
        <div className={['flex-1 min-h-0 bg-surface flex-col overflow-y-auto scrollbar-none', mobileTab === 'config' ? 'flex md:hidden' : 'hidden'].join(' ')}>
          <div className="p-4 space-y-5">

            {/* Versão: Original / Com IA [/ Traduzido] */}
            <div>
              <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">Versão</p>
              {(() => {
                const nTabs = translatedLang ? 3 : 2;
                const idx = activeTab === 'translated' ? 2 : activeTab === 'improved' ? 1 : 0;
                return (
                  <div className={`${translatedLang ? 'grid-cols-3' : 'grid-cols-2'} grid bg-surface-muted rounded-xl p-1 relative`}>
                    <div
                      className="absolute top-1 bottom-1 rounded-lg bg-surface shadow-sm pointer-events-none"
                      style={{
                        left: '4px',
                        width: `calc(${100/nTabs}% - ${nTabs === 2 ? 4 : 3}px)`,
                        transform: `translateX(${idx * 100}%)`,
                        transition: tabPillAnimated ? 'transform 260ms cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => { setActiveTab('original'); setTabPillAnimated(true); }}
                      className={`relative z-10 px-2 py-2 rounded-lg text-xs font-semibold transition-colors duration-200 text-center ${activeTab === 'original' ? 'text-dark' : 'text-muted'}`}
                    >
                      Original
                    </button>
                    <button
                      type="button"
                      onClick={() => { setActiveTab('improved'); setEditMode(false); setTabPillAnimated(true); }}
                      className={`relative z-10 flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs font-semibold transition-colors duration-200 ${activeTab === 'improved' ? 'text-dark' : 'text-muted'}`}
                    >
                      <span>✨</span> Com IA
                    </button>
                    {translatedLang && (
                      <button
                        type="button"
                        onClick={() => { setActiveTab('translated'); setEditMode(false); setTabPillAnimated(true); }}
                        className={`relative z-10 flex items-center justify-center gap-1 px-1 py-2 rounded-lg text-xs font-semibold transition-colors duration-200 ${activeTab === 'translated' ? 'text-dark' : 'text-muted'}`}
                      >
                        🌐 {RESUME_LANGUAGE_LABELS[translatedLang]}
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>

            <div>
              <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">Edição</p>
              <button
                type="button"
                onClick={() => {
                  if (!canEditActiveTab) return;
                  setEditMode((v) => !v);
                  setMobileTab('preview');
                }}
                disabled={!canEditActiveTab}
                className={`w-full rounded-2xl border px-4 py-3 text-left transition-all active:scale-[0.99] disabled:opacity-50 ${
                  editMode
                    ? 'border-transparent text-white shadow-sm'
                    : 'border-accent/20 bg-accent/5 text-dark'
                }`}
                style={editMode ? { background: 'linear-gradient(135deg, var(--color-accent), #a855f7)' } : undefined}
              >
                <span className="flex items-center gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${editMode ? 'bg-white/18 text-white' : 'bg-white text-accent shadow-sm'}`}>
                    <Icon name={editMode ? 'Check' : 'PenLine'} size={18} strokeWidth={2.4} />
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-sm font-black ${editMode ? 'text-white' : 'text-dark'}`}>
                      {!canEditActiveTab ? 'Versão somente leitura' : editMode ? 'Modo edição ativo' : 'Editar conteúdo no currículo'}
                    </span>
                    <span className={`mt-0.5 block text-xs leading-snug ${editMode ? 'text-white/75' : 'text-muted'}`}>
                      {!canEditActiveTab
                        ? 'A tradução pode ser baixada, mas não editada.'
                        : editMode
                          ? 'Toque nos textos do currículo para alterar.'
                          : 'Ativa o modo edição e abre o preview.'}
                    </span>
                  </span>
                </span>
              </button>
            </div>

            {/* Template */}
            <div>
              <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">Template</p>
              <div className="flex flex-wrap gap-1.5">
                {TEMPLATE_PILLS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { setTemplate(t.id); setTemplatePillAnimated(true); }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors duration-150 ${
                      template === t.id
                        ? 'bg-accent text-white'
                        : 'bg-surface-muted text-muted hover:text-dark'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Seções */}
            <div>
              <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">Seções</p>
              <div className="grid grid-cols-2 gap-1.5">
                {SECTION_LABELS.map(({ key, label }) => (
                  <button
                    key={key}
                    onClick={() => toggleSection(key)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold text-center transition-colors duration-150 ${
                      sections[key]
                        ? 'bg-accent text-white'
                        : 'bg-surface-muted text-muted hover:text-dark'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">
                Competências
                {!sections.skills && (
                  <span className="ml-1.5 text-warning font-semibold normal-case tracking-normal">(seção oculta)</span>
                )}
              </p>
              {editMode ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={handleSplitTechnicalSoft}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-muted px-3 py-2 text-xs font-semibold text-dark hover:border-accent/40 hover:bg-accent/5 hover:text-accent transition-colors"
                    >
                      <Icon name="Tag" size={12} />
                      Técnicas / Soft
                    </button>
                    <button
                      type="button"
                      onClick={handleAiOrganize}
                      disabled={aiOrganizing}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-muted px-3 py-2 text-xs font-semibold text-dark hover:border-accent/40 hover:bg-accent/5 hover:text-accent transition-colors disabled:opacity-50"
                    >
                      <Icon name={aiOrganizing ? 'Loader2' : 'Sparkles'} size={12} className={aiOrganizing ? 'animate-spin' : undefined} />
                      {aiOrganizing ? 'Organizando...' : 'Por domínio'}
                    </button>
                  </div>
                  <SkillGroupEditor
                    groups={editableGroups}
                    onChange={handleGroupsChange}
                    onAiOrganize={handleAiOrganize}
                    aiOrganizing={aiOrganizing}
                  />
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {editableGroups.filter(g => g.skills.length > 0).map(g => (
                    <span key={g.id} className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-muted px-2.5 py-1 text-[11px] font-semibold text-dark/60">
                      {g.name}
                      <span className="text-dark/35">{g.skills.length}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Aparência */}
            <div>
              <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">Aparência</p>
              <div className="bg-surface-muted rounded-xl px-3 py-3 flex items-center justify-between">
                {COLOR_THEMES.map((c) => (
                  <button
                    key={c.id} onClick={() => setColor(c)} title={c.name}
                    className="w-7 h-7 rounded-full transition-all duration-150 shrink-0"
                    style={{
                      background: c.accent,
                      opacity: color.id === c.id ? 1 : 0.55,
                      transform: color.id === c.id ? 'scale(1.18)' : 'scale(1)',
                      boxShadow: color.id === c.id ? `0 0 0 2px white, 0 0 0 3.5px ${c.accent}` : 'none',
                    }}
                  />
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* ── Mobile análise ── */}
        <div className={['flex-1 min-h-0 bg-surface flex-col overflow-y-auto scrollbar-none p-4 space-y-4', mobileTab === 'analysis' ? 'flex md:hidden' : 'hidden'].join(' ')}>
          {!matchRecord ? (
            <p className="text-xs text-muted">Carregando análise...</p>
          ) : (
            <>
              <button type="button" onClick={handleImprove} disabled={improving}
                className="w-full py-3 rounded-2xl text-sm font-bold text-white flex items-center justify-center gap-2 disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)' }}
              >
                {improving ? <><span className="animate-spin">⟳</span> Otimizando...</> : <>✦ Otimizar com IA</>}
              </button>
              {improveError && <p className="text-xs text-danger font-semibold text-center">{improveError}</p>}
              <AnalysisContent result={matchRecord.result} idSuffix="mobile" />
            </>
          )}
        </div>
      </div>

      {/* Mobile tab bar */}
      <div className="md:hidden shrink-0 flex bg-surface border-t border-border">
        <button
          onClick={() => setMobileTab('config')}
          className={`flex-1 py-3 text-sm font-semibold transition-colors ${mobileTab === 'config' ? 'text-accent border-t-2 border-accent -mt-px' : 'text-muted'}`}
        >
          Configurar
        </button>
        <button
          onClick={() => setMobileTab('preview')}
          className={`flex-1 py-3 text-sm font-semibold transition-colors ${mobileTab === 'preview' ? 'text-accent border-t-2 border-accent -mt-px' : 'text-muted'}`}
        >
          Preview
        </button>
        <button
          onClick={() => setMobileTab('analysis')}
          className={`flex-1 py-3 text-sm font-semibold transition-colors ${mobileTab === 'analysis' ? 'text-accent border-t-2 border-accent -mt-px' : 'text-muted'}`}
        >
          Análise
        </button>
      </div>

      {activeTab === 'improved' && improving && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/45 backdrop-blur-sm px-4">
          <div
            className="w-full max-w-md rounded-[28px] border border-white/60 bg-white/95 p-7 text-center shadow-[0_24px_80px_rgba(15,23,42,0.22)]"
            role="status"
            aria-live="polite"
          >
            <div
              className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full"
              style={{ background: 'linear-gradient(135deg, rgba(107,79,255,0.14), rgba(168,85,247,0.18))' }}
            >
              <div
                className="h-9 w-9 rounded-full border-4 animate-spin"
                style={{ borderColor: 'var(--color-accent)', borderTopColor: 'transparent' }}
              />
            </div>
            <p
              className="text-lg font-bold text-dark"
              style={{ fontFamily: 'var(--font-family-display)' }}
            >
              Melhorando seu currículo com IA
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Ajustando resumo e experiências com base na vaga para abrir o CV Builder já com a versão melhorada.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'improved' && improvedLoaded && showImproveSummary && !improving && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/45 backdrop-blur-sm px-4 py-6">
          <div className="w-full max-w-xl overflow-hidden rounded-[30px] border border-white/60 bg-white shadow-[0_28px_90px_rgba(15,23,42,0.24)]">
            <div className="border-b border-border bg-[linear-gradient(135deg,rgba(107,79,255,0.1),rgba(168,85,247,0.12))] px-6 py-5 sm:px-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-accent/15 bg-white/75 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-accent">
                    ✨ Versão com IA pronta
                  </span>
                  <p
                    className="mt-3 text-2xl font-bold text-dark"
                    style={{ fontFamily: 'var(--font-family-display)' }}
                  >
                    O que mudou no seu currículo
                  </p>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
                    A versão melhorada já está aberta no builder. Revise os ajustes abaixo e continue editando com o novo conteúdo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowImproveSummary(false)}
                  className="rounded-full border border-border bg-white px-3 py-1 text-sm font-bold text-muted transition-colors hover:text-dark"
                  aria-label="Fechar resumo das mudanças"
                >
                  Fechar
                </button>
              </div>
            </div>

            <div className="px-6 py-5 sm:px-7">
              <div className="grid gap-3">
                {improvementHighlights.map((highlight) => (
                  <div
                    key={highlight}
                    className="flex items-start gap-3 rounded-2xl border border-border bg-surface px-4 py-3"
                  >
                    <span
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black text-white"
                      style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)' }}
                    >
                      ✓
                    </span>
                    <p className="text-sm leading-relaxed text-dark/80">{highlight}</p>
                  </div>
                ))}
              </div>

              {matchRecord?.result.suggestions?.length ? (
                <div className="mt-5 rounded-2xl border border-accent/15 bg-accent/5 px-4 py-4">
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-accent/80">
                    Próximo foco
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-dark/75">
                    {matchRecord.result.suggestions[0]}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-border bg-white px-6 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-7">
              <button
                type="button"
                onClick={() => setShowImproveSummary(false)}
                className="rounded-2xl border border-border px-4 py-3 text-sm font-bold text-dark transition-colors hover:border-accent/40 hover:text-accent"
              >
                Continuar revisando
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowImproveSummary(false);
                  setEditMode(true);
                  setMobileTab('preview');
                }}
                className="rounded-2xl px-5 py-3 text-sm font-bold text-white transition-all hover:-translate-y-px hover:shadow-lg"
                style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)' }}
              >
                Abrir versão melhorada
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
