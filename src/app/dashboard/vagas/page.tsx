'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { Icon } from '@/components/shared/Icon';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { ApiError, getMyProfile, getMyResumes, getResume, getCvProfiles, searchJobs } from '@/lib/api';
import { getSafeErrorMessage } from '@/lib/error-messages';
import { track } from '@/lib/analytics';
import { requestFeedbackPulse } from '@/lib/feedback-pulse';
import {
  buildInitialJobSearchProfile,
  buildJobSearchCacheKey,
  clearJobSearchContext,
  getCachedJobSearch,
  JOB_SEARCH_CACHE_TTL_MS,
  minutesUntilCacheExpires,
  readJobSearchContext,
  REMOTE_PREFERENCE_OPTIONS,
  setCachedJobSearch,
} from '@/lib/job-search';
import {
  CvProfile,
  JobSearchProfileInput,
  JobSearchRemotePreference,
  JobSearchRequest,
  JobSearchResponse,
  Resume,
  ResumeListItem,
  UserProfile,
} from '@/lib/types';
import { CompanyAvatar } from '@/components/shared/CompanyAvatar';
import { getSourceMeta } from '@/lib/job-sources';

const DEFAULT_LIMIT = 10;
const ITEMS_PER_PAGE = 5;
const FAVORITES_KEY = 'cvstriker:job-favorites';

function readFavorites(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function writeFavorites(favs: Set<string>) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favs]));
  } catch {}
}

type SearchOrigin = 'cache' | 'live' | null;

// Arrays diretamente — sem stringify/parse de strings delimitadas na UI
type SearchFormState = {
  targetTitle: string;
  seniority: string;
  skills: string[];
  preferredLocations: string[];
  languages: string[];
  remotePreference: JobSearchRemotePreference;
  limit: number;
};

function toFormState(profile: JobSearchProfileInput): SearchFormState {
  return {
    targetTitle: profile.targetTitle,
    seniority: profile.seniority,
    skills: profile.skills,
    preferredLocations: profile.preferredLocations,
    languages: profile.languages,
    remotePreference: profile.remotePreference,
    limit: DEFAULT_LIMIT,
  };
}

function toSearchRequest(form: SearchFormState): JobSearchRequest {
  return {
    targetTitle: form.targetTitle.trim(),
    seniority: form.seniority.trim(),
    skills: form.skills,
    preferredLocations: form.preferredLocations,
    remotePreference: form.remotePreference,
    languages: form.languages,
    limit: form.limit,
  };
}

function getProfileLocation(profile: UserProfile | null): string | null {
  if (!profile) return null;
  const value = [profile.city, profile.state].filter(Boolean).join(', ').trim();
  return value || null;
}

function mapSearchError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Sua sessão expirou. Faça login novamente para continuar buscando vagas.';
    if (error.status === 400 || error.status === 422) return 'Revise o cargo, skills e preferências antes de buscar vagas.';
    if (error.status === 503) return 'O serviço de busca está indisponível no momento. Tente novamente em alguns minutos.';
    if (error.status >= 500) return 'A busca de vagas falhou por instabilidade do serviço. Tente novamente em instantes.';
  }
  return getSafeErrorMessage(error, 'Não foi possível concluir a busca agora. Tente novamente.');
}

function scoreTone(score: number) {
  if (score >= 80) {
    return { label: 'Excelente', text: 'text-success' };
  }
  if (score >= 60) {
    return { label: 'Vale revisar', text: 'text-warning' };
  }
  return { label: 'Baixo match', text: 'text-muted' };
}

function sortJobs(jobs: JobSearchResponse['jobs']): JobSearchResponse['jobs'] {
  return [...jobs].sort((a, b) => {
    const aDate = a.postedAt ? new Date(`${a.postedAt}T00:00:00`).getTime() : 0;
    const bDate = b.postedAt ? new Date(`${b.postedAt}T00:00:00`).getTime() : 0;
    if (bDate !== aDate) return bDate - aDate;
    return b.matchScore - a.matchScore;
  });
}

function stripHtml(value: string): string {
  return value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function normalizeJobDescription(value: string | undefined | null): string {
  if (!value) return '';
  return stripHtml(value)
    .replace(/\s*;\s*/g, '; ')
    .replace(/([.!?:])(?=\S)/g, '$1 ')
    .replace(/([a-zà-ÿ])([A-ZÀ-Ý])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function needsContinuationHint(value: string): boolean {
  const text = value.trim();
  if (!text) return false;
  if (/(\.\.\.|…)$/.test(text)) return false;
  return !/[.!?)]$/.test(text);
}

function withContinuationHint(value: string, shouldHint: boolean): string {
  const text = value.trim().replace(/[,:;\s]+$/, '');
  if (!text || !shouldHint || !needsContinuationHint(text)) return value;
  return `${text}...`;
}

function buildImportJobDescriptionPayload(job: JobSearchResponse['jobs'][number]): string {
  return JSON.stringify({
    text: job.description || stripHtml(job.descriptionSnippet || ''),
    ts: Date.now(),
  });
}

function formatPostedAt(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function timeAgo(ts: number): string {
  const minutes = Math.floor((Date.now() - ts) / 60000);
  if (minutes < 2) return 'agora há pouco';
  if (minutes < 60) return `${minutes} min atrás`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h atrás`;
}

function MatchRing({ score }: { score: number }) {
  const tone = scoreTone(score);
  const r = 26;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - score / 100);
  return (
    <div className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center">
      <svg width="68" height="68" viewBox="0 0 68 68" className="-rotate-90" aria-hidden="true">
        <circle cx="34" cy="34" r={r} fill="none" stroke="currentColor" strokeWidth="5" className="text-border" />
        <circle
          cx="34" cy="34" r={r} fill="none" stroke="currentColor" strokeWidth="5"
          strokeDasharray={`${circ}`}
          strokeDashoffset={`${offset}`}
          strokeLinecap="round"
          className={tone.text}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={`text-lg font-black tabular-nums leading-none ${tone.text}`}>{score}</span>
      </div>
    </div>
  );
}

function buildPageNumbers(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const cur = currentPage + 1;
  const show = new Set<number>([1, totalPages]);
  for (let d = -1; d <= 1; d++) {
    const p = cur + d;
    if (p >= 1 && p <= totalPages) show.add(p);
  }
  const sorted = [...show].sort((a, b) => a - b);
  const pages: (number | 'ellipsis')[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) pages.push('ellipsis');
    pages.push(sorted[i]);
  }
  return pages;
}

// ── UI atoms ────────────────────────────────────────────────────────────────

const INPUT_CLS =
  'w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-dark placeholder-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors';

function PillGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-all duration-150 border ${
              active
                ? 'bg-accent text-white border-accent shadow-sm'
                : 'bg-surface text-muted border-border hover:border-accent/40 hover:text-dark'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function SkillChip({
  label,
  active,
  fromResume,
  onToggle,
  onRemove,
}: {
  label: string;
  active: boolean;
  fromResume: boolean;
  onToggle: () => void;
  onRemove?: () => void;
}) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-150 cursor-pointer select-none ${
        active
          ? 'bg-accent text-white border-accent shadow-sm'
          : 'bg-surface text-muted border-border hover:border-accent/40 hover:text-dark'
      }`}
      onClick={onToggle}
      role="checkbox"
      aria-checked={active}
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' || e.key === ' ' ? onToggle() : undefined}
    >
      {fromResume && !active && (
        <span className="opacity-40 text-[10px]">·</span>
      )}
      {label}
      {!fromResume && onRemove && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className={`ml-0.5 rounded-full p-0.5 transition-colors ${active ? 'hover:bg-white/20' : 'hover:bg-danger/10 hover:text-danger'}`}
          aria-label={`Remover ${label}`}
        >
          <Icon name="X" size={10} strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
}

function ResultCard({
  job,
  onAnalyze,
  isFavorited,
  onToggleFavorite,
}: {
  job: JobSearchResponse['jobs'][number];
  onAnalyze: () => void;
  isFavorited: boolean;
  onToggleFavorite: () => void;
}) {
  const postedAt = formatPostedAt(job.postedAt);
  const [expanded, setExpanded] = useState(false);
  const fullDescription = normalizeJobDescription(job.description);
  const snippetDescription = normalizeJobDescription(job.descriptionSnippet);
  const collapsedDescription = fullDescription || snippetDescription;
  const hasFullDescription = fullDescription.length > 320;
  const collapsedText = withContinuationHint(collapsedDescription, !fullDescription && !!job.url);
  const descriptionText = expanded && fullDescription ? fullDescription : collapsedText;
  const shouldClampDescription = !expanded && collapsedDescription.length > 320;
  const tone = scoreTone(job.matchScore);
  const meta = getSourceMeta(job.source);
  const reasonsPreview = job.matchReasons.slice(0, 3);
  const gapsPreview = job.matchGaps.slice(0, 3);

  return (
    <Card hoverable={false} className="overflow-hidden border-border/80 !p-0 transition-all hover:border-accent/25 hover:shadow-[0_16px_42px_rgba(107,79,255,0.10)]">
      <div className="p-5 space-y-4">
        {/* Header: avatar + ring + info + actions */}
        <div className="flex items-start gap-4">
          <div className="flex flex-col items-center gap-2 shrink-0">
            <CompanyAvatar company={job.company || 'Empresa'} size="sm" />
            <MatchRing score={job.matchScore} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start gap-x-2 gap-y-1 mb-1">
              <h3 className="text-base font-bold text-dark leading-snug">
                {job.url ? (
                  <a
                    href={job.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => track('job_opened', { url: job.url, source: job.source, match_score: job.matchScore })}
                    className="hover:text-accent hover:underline transition-colors"
                  >
                    {job.title || 'Vaga sem título'}
                  </a>
                ) : (
                  job.title || 'Vaga sem título'
                )}
              </h3>
              {job.source && (
                <span
                  className="shrink-0 self-center rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{ color: meta.color, background: meta.bg }}
                >
                  {meta.label}
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-dark/70 mb-1.5">{job.company || 'Empresa não informada'}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              {job.location && (
                <span className="flex items-center gap-1">
                  <Icon name="MapPin" size={11} strokeWidth={2.2} />
                  {job.location}
                </span>
              )}
              {job.employmentType && (
                <span className="flex items-center gap-1">
                  <Icon name="Briefcase" size={11} strokeWidth={2.2} />
                  {job.employmentType}
                </span>
              )}
              {job.seniority && <span>{job.seniority}</span>}
              {job.isRemote === true && <span className="font-semibold text-success">Remoto</span>}
              {postedAt && (
                <span className="flex items-center gap-1">
                  <Icon name="Calendar" size={11} strokeWidth={2.2} />
                  {postedAt}
                </span>
              )}
              <span className={`font-semibold ${tone.text}`}>{tone.label}</span>
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-1.5">
            <button
              type="button"
              onClick={onAnalyze}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-xs font-bold text-white shadow-sm shadow-accent/20 transition-all hover:-translate-y-0.5 hover:bg-accent-hover"
            >
              <Icon name="Zap" size={13} strokeWidth={2.2} />
              <span className="hidden sm:inline">Analisar</span>
            </button>
            <a
              href={job.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => track('job_opened', { url: job.url, source: job.source, match_score: job.matchScore })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-accent/50 bg-accent/8 px-3 py-2 text-xs font-bold text-accent transition-all hover:-translate-y-0.5 hover:border-accent hover:bg-accent/15"
            >
              <Icon name="ArrowUpRight" size={13} strokeWidth={2.4} />
              <span className="hidden sm:inline">Acessar vaga</span>
            </a>
            <button
              type="button"
              onClick={onToggleFavorite}
              title={isFavorited ? 'Remover dos salvos' : 'Salvar para depois'}
              className={`inline-flex items-center justify-center rounded-xl border p-2 transition-colors ${
                isFavorited
                  ? 'border-warning/30 bg-warning/10 text-warning hover:bg-warning/15'
                  : 'border-border bg-surface text-muted hover:border-warning/30 hover:text-warning'
              }`}
            >
              <Icon name={isFavorited ? 'Bookmark' : 'BookmarkPlus'} size={15} strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {descriptionText && (
          <div className="space-y-3 rounded-2xl border border-border/70 bg-surface-muted/45 p-4">
            <div className="relative">
              <p
                className="text-sm leading-relaxed text-dark/75"
                style={shouldClampDescription ? {
                  display: '-webkit-box',
                  WebkitBoxOrient: 'vertical',
                  WebkitLineClamp: 5,
                  overflow: 'hidden',
                } : undefined}
              >
                {descriptionText}
              </p>
              {shouldClampDescription && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-surface-muted via-surface-muted/90 to-transparent" />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {hasFullDescription && (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline"
                >
                  {expanded ? 'Ver menos' : 'Ver mais detalhes'}
                  <Icon name={expanded ? 'ChevronUp' : 'ChevronDown'} size={13} strokeWidth={2.4} />
                </button>
              )}
              {job.url && (
                <a
                  href={job.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => track('job_opened', { url: job.url, source: job.source, match_score: job.matchScore, entry_point: 'description_read_more' })}
                  className="inline-flex items-center gap-1 rounded-full border border-accent/25 bg-surface px-3 py-1.5 text-xs font-bold text-accent transition-all hover:-translate-y-0.5 hover:border-accent/50 hover:bg-accent/10"
                >
                  Leia mais na vaga
                  <Icon name="ArrowUpRight" size={12} strokeWidth={2.4} />
                </a>
              )}
            </div>
          </div>
        )}

        <div className="grid gap-3 lg:grid-cols-2">
          <div className="rounded-2xl border border-success/20 bg-success/5 p-4">
            <p className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-success">
              <Icon name="CheckCircle2" size={14} strokeWidth={2.4} />
              Por que faz sentido
            </p>
            {job.matchReasons.length > 0 ? (
              <ul className="space-y-2 text-sm text-dark/75">
                {reasonsPreview.map((reason, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-success shrink-0" />
                    <span>{stripHtml(reason)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-dark/60">A vaga apareceu com score alto, mas sem justificativas detalhadas nesta rodada.</p>
            )}
          </div>
          <div className="rounded-2xl border border-warning/20 bg-warning/5 p-4">
            <p className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-warning">
              <Icon name="AlertTriangle" size={14} strokeWidth={2.4} />
              Antes de aplicar
            </p>
            {job.matchGaps.length > 0 ? (
              <ul className="space-y-2 text-sm text-dark/75">
                {gapsPreview.map((gap, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-warning shrink-0" />
                    <span>{stripHtml(gap)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-dark/60">Sem gaps importantes sinalizados para esta vaga.</p>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

// ── Senioridade options ──────────────────────────────────────────────────────

const SENIORITY_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Qualquer' },
  { value: 'estágio', label: 'Estágio' },
  { value: 'júnior', label: 'Júnior' },
  { value: 'pleno', label: 'Pleno' },
  { value: 'sênior', label: 'Sênior' },
  { value: 'liderança', label: 'Liderança' },
];

// ── Page ────────────────────────────────────────────────────────────────────

const IMPORT_JOB_DESC_KEY = 'cvstriker:import-job-desc';

export default function VagasPage() {
  const initialContextRef = useRef(readJobSearchContext());
  const [cvProfiles, setCvProfiles] = useState<CvProfile[]>([]);
  const [selectedCvProfile, setSelectedCvProfile] = useState<CvProfile | null>(null);
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [selectedResume, setSelectedResume] = useState<Resume | null>(null);
  const [profileLocation, setProfileLocation] = useState<string | null>(null);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [loadingResume, setLoadingResume] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [skillsExpanded, setSkillsExpanded] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [emptyMessage, setEmptyMessage] = useState<string | null>(null);
  const [suggestedTargetTitle, setSuggestedTargetTitle] = useState<string | null>(null);

  const [form, setForm] = useState<SearchFormState>({
    targetTitle: '',
    seniority: '',
    skills: [],
    preferredLocations: [],
    languages: [],
    remotePreference: 'any',
    limit: DEFAULT_LIMIT,
  });

  // Skills sugeridas pelo currículo (para montar os chips)
  const [resumeSkillSuggestions, setResumeSkillSuggestions] = useState<string[]>([]);
  const [resumeLanguageSuggestions, setResumeLanguageSuggestions] = useState<string[]>([]);

  // Inputs para adicionar itens custom
  const [skillInput, setSkillInput] = useState('');
  const [locationInput, setLocationInput] = useState('');

  const [results, setResults] = useState<JobSearchResponse | null>(null);
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [resultsOrigin, setResultsOrigin] = useState<SearchOrigin>(null);
  const [cacheExpiresIn, setCacheExpiresIn] = useState<number | null>(null);
  const [lastSearchAt, setLastSearchAt] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set());
  const [autoLoadedFromCache, setAutoLoadedFromCache] = useState(false);
  const [sortBy, setSortBy] = useState<'match' | 'date'>('match');

  useEffect(() => {
    setFavorites(readFavorites());
  }, []);

  function toggleFavorite(url: string) {
    setFavorites((prev) => {
      const next = new Set(prev);
      const wasSaved = next.has(url);
      if (wasSaved) next.delete(url);
      else next.add(url);
      writeFavorites(next);
      track(wasSaved ? 'job_unsaved' : 'job_saved', { url });
      return next;
    });
  }

  // Bootstrap
  useEffect(() => {
    const context = initialContextRef.current;
    setSuggestedTargetTitle(context?.targetTitle?.trim() || null);

    Promise.all([
      getMyResumes(),
      getMyProfile().catch(() => null),
      getCvProfiles().catch(() => [] as CvProfile[]),
    ])
      .then(([resumeList, profile, profiles]) => {
        setResumes(resumeList);
        setProfileLocation(getProfileLocation(profile));

        const activeProfiles = profiles.filter((p) => !p.archivedAt);
        setCvProfiles(activeProfiles);

        const contextProfile = context?.resumeId
          ? activeProfiles.find((p) => p.sourceResumeId === context.resumeId)
          : null;
        const defaultProfile =
          contextProfile ??
          activeProfiles.find((p) => p.isPrimary) ??
          activeProfiles[0] ??
          null;

        setSelectedCvProfile(defaultProfile);
        setSelectedResumeId(defaultProfile?.sourceResumeId ?? resumeList[0]?.id ?? '');
      })
      .catch((error) => {
        setBootstrapError(getSafeErrorMessage(error, 'Não foi possível carregar a busca de vagas.'));
      })
      .finally(() => {
        clearJobSearchContext();
        setLoadingBootstrap(false);
      });
  }, []);

  // Resume load
  useEffect(() => {
    if (!selectedResumeId && !selectedCvProfile?.resumeData) {
      setSelectedResume(null);
      return;
    }

    setSearchError(null);
    setResults(null);
    setResultsOrigin(null);
    setCacheExpiresIn(null);
    setLastSearchAt(null);
    setEmptyMessage(null);

    if (selectedCvProfile?.resumeData) {
      const initialProfile = buildInitialJobSearchProfile(selectedCvProfile.resumeData, {
        targetTitle: suggestedTargetTitle,
        preferredLocation: profileLocation,
      });
      setForm((current) => ({
        ...toFormState(initialProfile),
        skills: [],
        languages: [],
        limit: current.limit || DEFAULT_LIMIT,
      }));
      setResumeSkillSuggestions(initialProfile.skills);
      setResumeLanguageSuggestions(initialProfile.languages);
      return;
    }

    if (!selectedResumeId) return;

    setLoadingResume(true);
    getResume(selectedResumeId)
      .then((resume) => {
        setSelectedResume(resume);
        const initialProfile = buildInitialJobSearchProfile(resume, {
          targetTitle: suggestedTargetTitle,
          preferredLocation: profileLocation,
        });
        setForm((current) => ({
          ...toFormState(initialProfile),
          skills: [],
          languages: [],
          limit: current.limit || DEFAULT_LIMIT,
        }));
        setResumeSkillSuggestions(initialProfile.skills);
        setResumeLanguageSuggestions(initialProfile.languages);
      })
      .catch((error) => {
        setBootstrapError(getSafeErrorMessage(error, 'Não foi possível carregar o currículo selecionado.'));
      })
      .finally(() => setLoadingResume(false));
  }, [selectedResumeId, selectedCvProfile, profileLocation, suggestedTargetTitle]);

  const request = useMemo(() => toSearchRequest(form), [form]);
  const cacheKey = useMemo(
    () => (selectedResumeId ? buildJobSearchCacheKey(selectedResumeId, request, request.limit) : ''),
    [request, selectedResumeId],
  );

  // Auto-load cache when landing on the page with a previous search for this profile
  useEffect(() => {
    if (!cacheKey || !selectedResumeId || loadingBootstrap || loadingResume) return;
    if (results !== null) return;

    const cached = getCachedJobSearch(cacheKey);
    if (!cached) return;

    const ordered = sortJobs(cached.response.jobs);
    setResults({ ...cached.response, jobs: ordered });
    setSelectedSources([]);
    setCurrentPage(0);
    setResultsOrigin('cache');
    setCacheExpiresIn(minutesUntilCacheExpires(cached));
    setLastSearchAt(cached.createdAt);
    setAutoLoadedFromCache(true);
    if (ordered.length === 0) {
      setEmptyMessage('Nenhuma vaga encontrada com esse perfil nesta sessão. Ajuste o cargo ou as skills e clique em "Nova busca".');
    }
  }, [cacheKey, selectedResumeId, loadingBootstrap, loadingResume, results]);

  async function executeSearch(options?: { bypassCache?: boolean }) {
    if (!selectedResumeId) return;

    setSearchError(null);
    setEmptyMessage(null);
    setAutoLoadedFromCache(false);

    if (!request.targetTitle && request.skills.length === 0) {
      setSearchError('Preencha ao menos o cargo alvo ou selecione algumas skills antes de buscar.');
      return;
    }

    track('job_search_started', {
      target_title: request.targetTitle,
      seniority: request.seniority,
      skills_count: request.skills.length,
      remote_preference: request.remotePreference,
      bypass_cache: options?.bypassCache ?? false,
    });

    if (!options?.bypassCache) {
      const cached = getCachedJobSearch(cacheKey);
      if (cached) {
        const ordered = sortJobs(cached.response.jobs);
        setResults({ ...cached.response, jobs: ordered });
        setSelectedSources(cached.response.sourcesUsed);
        setCurrentPage(0);
        setResultsOrigin('cache');
        setCacheExpiresIn(minutesUntilCacheExpires(cached));
        setLastSearchAt(cached.createdAt);
        if (ordered.length === 0) {
          setEmptyMessage('Nenhuma vaga encontrada com esse perfil nesta sessão. Ajuste o cargo ou as skills e clique em "Nova busca".');
        }
        return;
      }
    }

    setLoadingSearch(true);
    try {
      const response = await searchJobs(request);
      const ordered: JobSearchResponse = {
        ...response,
        jobs: sortJobs(response.jobs),
      };
      const entry = setCachedJobSearch(cacheKey, selectedResumeId, request.limit, ordered);
      setResults(ordered);
      setSelectedSources([]);
      setCurrentPage(0);
      setResultsOrigin('live');
      setCacheExpiresIn(Math.ceil(JOB_SEARCH_CACHE_TTL_MS / 60000));
      setLastSearchAt(entry.createdAt);
      if (ordered.jobs.length === 0) {
        setEmptyMessage('Nenhuma vaga encontrada com esse perfil agora. Ajuste cargo, skills ou localidades e tente novamente.');
      }
      requestFeedbackPulse('job_search', {
        target_title: request.targetTitle,
        jobs_count: ordered.jobs.length,
        sources_count: ordered.sourcesUsed.length,
      });
    } catch (error) {
      setResults(null);
      setResultsOrigin(null);
      setCacheExpiresIn(null);
      setLastSearchAt(null);
      setSearchError(mapSearchError(error));
    } finally {
      setLoadingSearch(false);
    }
  }

  function handleAnalyze(job: JobSearchResponse['jobs'][number]) {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        IMPORT_JOB_DESC_KEY,
        buildImportJobDescriptionPayload(job),
      );
    }
    window.open('/dashboard/analisar', '_blank');
  }

  // Skills helpers
  function toggleSkill(skill: string) {
    setForm((f) => ({
      ...f,
      skills: f.skills.includes(skill) ? f.skills.filter((s) => s !== skill) : [...f.skills, skill],
    }));
  }

  function addCustomSkill() {
    const trimmed = skillInput.trim();
    if (!trimmed || form.skills.includes(trimmed)) { setSkillInput(''); return; }
    setForm((f) => ({ ...f, skills: [...f.skills, trimmed] }));
    setSkillInput('');
  }

  function removeCustomSkill(skill: string) {
    setForm((f) => ({ ...f, skills: f.skills.filter((s) => s !== skill) }));
  }

  function toggleLanguage(lang: string) {
    setForm((f) => ({
      ...f,
      languages: f.languages.includes(lang) ? f.languages.filter((l) => l !== lang) : [...f.languages, lang],
    }));
  }

  function addLocation() {
    const trimmed = locationInput.trim();
    if (!trimmed || form.preferredLocations.includes(trimmed)) { setLocationInput(''); return; }
    setForm((f) => ({ ...f, preferredLocations: [...f.preferredLocations, trimmed] }));
    setLocationInput('');
  }

  function removeLocation(loc: string) {
    setForm((f) => ({ ...f, preferredLocations: f.preferredLocations.filter((l) => l !== loc) }));
  }

  function toggleSource(source: string) {
    setSelectedSources((prev) =>
      prev.length === 1 && prev[0] === source ? [] : [source],
    );
    setCurrentPage(0);
  }

  const filteredJobs = useMemo(() => {
    if (!results) return [];
    let jobs = results.jobs;
    if (selectedSources.length > 0) {
      jobs = jobs.filter((job) => selectedSources.includes(job.source));
    }
    if (sortBy === 'match') {
      return [...jobs].sort((a, b) => b.matchScore - a.matchScore);
    }
    return [...jobs].sort((a, b) => {
      const aDate = a.postedAt ? new Date(`${a.postedAt}T00:00:00`).getTime() : 0;
      const bDate = b.postedAt ? new Date(`${b.postedAt}T00:00:00`).getTime() : 0;
      if (bDate !== aDate) return bDate - aDate;
      return b.matchScore - a.matchScore;
    });
  }, [results, selectedSources, sortBy]);

  // Skills customizadas = skills ativas que não vieram do currículo
  const customSkills = form.skills.filter((s) => !resumeSkillSuggestions.includes(s));

  if (loadingBootstrap) return <LoadingSpinner message="Preparando sua busca de vagas..." />;

  if (bootstrapError) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm font-semibold text-danger">
        {bootstrapError}
      </div>
    );
  }

  const hasResumes = cvProfiles.length > 0 || resumes.length > 0;
  const selectedSkillsCount = form.skills.length;
  const selectedLanguagesCount = form.languages.length;
  const selectedLocationsCount = form.preferredLocations.length;
  const hasSearchIntent = Boolean(form.targetTitle.trim() || selectedSkillsCount > 0);

  const SKILLS_COLLAPSE_COUNT = 6;
  const selectedResumeSkills = resumeSkillSuggestions.filter((s) => form.skills.includes(s));
  const unselectedResumeSkills = resumeSkillSuggestions.filter((s) => !form.skills.includes(s));
  const visibleUnselected = skillsExpanded ? unselectedResumeSkills : unselectedResumeSkills.slice(0, SKILLS_COLLAPSE_COUNT);
  const hiddenSkillsCount = unselectedResumeSkills.length - SKILLS_COLLAPSE_COUNT;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buscar Vagas"
        subtitle="Monte uma busca a partir do seu currículo e compare as vagas pela aderência real antes de abrir cada link."
      />

      {/* Banner: cargo sugerido da análise */}
      {suggestedTargetTitle && (
        <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm">
          <Icon name="Sparkles" size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-sky-500" />
          <p className="text-sky-800 leading-snug">
            <span className="font-semibold">Cargo trazido da sua análise:</span>{' '}
            <span className="font-bold">{suggestedTargetTitle}</span>
            {' '}— você pode editar antes de buscar.
          </p>
        </div>
      )}

      {!hasResumes && (
        <Card hoverable={false}>
          <div className="flex flex-col gap-4 py-4 text-center sm:text-left">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-warning/10 text-warning sm:mx-0">
              <Icon name="FileText" size={24} strokeWidth={2} />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-dark">Você precisa de um currículo antes de buscar vagas</h2>
              <p className="text-sm leading-relaxed text-muted">
                Crie ou importe um currículo e volte aqui. Ele será usado como ponto de partida — você edita tudo antes de buscar.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/dashboard/curriculos">
                <Button variant="primary">Ir para Meus Currículos</Button>
              </Link>
              <Link href="/dashboard/analisar">
                <Button variant="secondary">Voltar para análise</Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      {hasResumes && (
        <div className="space-y-6">

          {/* Formulário unificado */}
          <Card hoverable={false} className="overflow-hidden border-accent/15 !p-0">
            <div className="border-b border-border bg-gradient-to-r from-accent-subtle via-surface to-surface px-5 py-4 sm:px-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-white shadow-sm shadow-accent/20">
                    <Icon name="Search" size={20} strokeWidth={2.4} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-dark">Configure o radar de vagas</h2>
                    <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                      Use o currículo como base, ajuste cargo, formato e skills. A lista vem ordenada pela aderência com seu perfil.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className={`rounded-full border px-3 py-1 text-xs font-bold ${
                    hasSearchIntent
                      ? 'border-success/20 bg-success/10 text-success'
                      : 'border-warning/20 bg-warning/10 text-warning'
                  }`}>
                    {hasSearchIntent ? 'Pronto para buscar' : 'Defina cargo ou skills'}
                  </span>
                  <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-bold text-muted">
                    {selectedSkillsCount} {selectedSkillsCount === 1 ? 'skill' : 'skills'}
                  </span>
                  <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-bold text-muted">
                    {selectedLanguagesCount} {selectedLanguagesCount === 1 ? 'idioma' : 'idiomas'}
                  </span>
                  <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-bold text-muted">
                    {selectedLocationsCount > 0 ? `${selectedLocationsCount} local` : 'Brasil'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">

              {/* Currículo base */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-dark/60 uppercase tracking-wider">Currículo</label>
                {cvProfiles.length > 1 ? (
                  <select
                    value={selectedCvProfile?.id ?? ''}
                    onChange={(e) => {
                      const profile = cvProfiles.find((p) => p.id === e.target.value) ?? null;
                      if (profile) {
                        setSelectedCvProfile(profile);
                        setSelectedResumeId(profile.sourceResumeId ?? '');
                      }
                    }}
                    className={INPUT_CLS}
                  >
                    {cvProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}{p.isPrimary ? ' (Base)' : ''}
                      </option>
                    ))}
                  </select>
                ) : cvProfiles.length === 1 ? (
                  <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-sm">
                    <span className="text-dark font-medium">{cvProfiles[0].name}</span>
                    {cvProfiles[0].sourceResumeId && (
                      <Link href={`/dashboard/curriculos/${cvProfiles[0].sourceResumeId}`} className="text-xs font-semibold text-accent hover:underline">
                        Editar
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-sm">
                    <span className="text-dark font-medium">{selectedResume?.name || 'Currículo'}</span>
                    {selectedResumeId && (
                      <Link href={`/dashboard/curriculos/${selectedResumeId}`} className="text-xs font-semibold text-accent hover:underline">
                        Editar
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {loadingResume ? (
                <div className="rounded-2xl border border-border bg-surface-muted px-4 py-6">
                  <LoadingSpinner message="Carregando sugestões do currículo..." />
                </div>
              ) : (
                <>
                  {/* Cargo alvo */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-dark/60 uppercase tracking-wider">Cargo alvo</label>
                    <input
                      value={form.targetTitle}
                      onChange={(e) => setForm((f) => ({ ...f, targetTitle: e.target.value }))}
                      placeholder="Ex.: Desenvolvedor Frontend"
                      className={INPUT_CLS}
                      onKeyDown={(e) => e.key === 'Enter' && executeSearch()}
                    />
                  </div>

                  {/* Senioridade */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-dark/60 uppercase tracking-wider">Senioridade</label>
                    <PillGroup
                      options={SENIORITY_OPTIONS}
                      value={form.seniority}
                      onChange={(v) => setForm((f) => ({ ...f, seniority: v }))}
                    />
                  </div>

                  {/* Formato */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-dark/60 uppercase tracking-wider">Formato</label>
                    <PillGroup
                      options={REMOTE_PREFERENCE_OPTIONS}
                      value={form.remotePreference}
                      onChange={(v) => setForm((f) => ({ ...f, remotePreference: v }))}
                    />
                  </div>

                  {/* Localidade */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-dark/60 uppercase tracking-wider">Localidade</label>
                    {form.preferredLocations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {form.preferredLocations.map((loc) => (
                          <span key={loc} className="inline-flex items-center gap-1.5 rounded-full bg-accent text-white border border-accent px-3 py-1 text-xs font-semibold">
                            {loc}
                            <button type="button" onClick={() => removeLocation(loc)} className="hover:bg-white/20 rounded-full p-0.5" aria-label={`Remover ${loc}`}>
                              <Icon name="X" size={10} strokeWidth={2.5} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input
                        value={locationInput}
                        onChange={(e) => setLocationInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addLocation())}
                        placeholder="Ex.: São Paulo, remoto Brasil"
                        className={INPUT_CLS}
                      />
                      <button type="button" onClick={addLocation} className="shrink-0 rounded-xl border border-border px-3 py-2 text-sm font-bold text-muted hover:border-accent/40 hover:text-accent transition-colors" aria-label="Adicionar localidade">
                        <Icon name="Plus" size={16} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>

                  {/* Skills */}
                  {resumeSkillSuggestions.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className="block text-xs font-bold text-dark/60 uppercase tracking-wider">Skills</label>
                        {form.skills.length > 0 && (
                          <span className="text-[11px] font-semibold text-muted bg-surface-muted px-2 py-0.5 rounded-full border border-border">
                            {form.skills.length} selecionadas
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {/* Skills selecionadas do currículo — sempre visíveis */}
                        {selectedResumeSkills.map((skill) => (
                          <SkillChip key={skill} label={skill} active={true} fromResume={true} onToggle={() => toggleSkill(skill)} />
                        ))}
                        {/* Custom skills — sempre visíveis */}
                        {customSkills.map((skill) => (
                          <SkillChip key={skill} label={skill} active={true} fromResume={false} onToggle={() => removeCustomSkill(skill)} onRemove={() => removeCustomSkill(skill)} />
                        ))}
                        {/* Skills não selecionadas — colapsadas por padrão */}
                        {visibleUnselected.map((skill) => (
                          <SkillChip key={skill} label={skill} active={false} fromResume={true} onToggle={() => toggleSkill(skill)} />
                        ))}
                        {/* Toggle expandir/colapsar */}
                        {hiddenSkillsCount > 0 && !skillsExpanded && (
                          <button
                            type="button"
                            onClick={() => setSkillsExpanded(true)}
                            className="inline-flex items-center gap-1 rounded-full border border-dashed border-accent/40 px-3 py-1 text-xs font-semibold text-accent/70 hover:border-accent hover:text-accent transition-colors"
                          >
                            <Icon name="ChevronDown" size={12} strokeWidth={2.5} />
                            + Ver todas ({unselectedResumeSkills.length})
                          </button>
                        )}
                        {skillsExpanded && hiddenSkillsCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setSkillsExpanded(false)}
                            className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted hover:text-dark transition-colors"
                          >
                            <Icon name="ChevronUp" size={12} strokeWidth={2.5} />
                            Mostrar menos
                          </button>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={skillInput}
                          onChange={(e) => setSkillInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomSkill())}
                          placeholder="Adicionar outra skill..."
                          className="flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-xs text-dark placeholder-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                        />
                        <button type="button" onClick={addCustomSkill} className="shrink-0 rounded-xl border border-border px-3 py-2 text-xs font-bold text-muted hover:border-accent/40 hover:text-accent transition-colors">
                          <Icon name="Plus" size={14} strokeWidth={2.5} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Idiomas */}
                  {resumeLanguageSuggestions.length > 0 && (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-dark/60 uppercase tracking-wider">Idiomas</label>
                      <div className="flex flex-wrap gap-2">
                        {resumeLanguageSuggestions.map((lang) => (
                          <SkillChip key={lang} label={lang} active={form.languages.includes(lang)} fromResume={true} onToggle={() => toggleLanguage(lang)} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quantidade de resultados */}
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-xs font-bold text-dark/60 uppercase tracking-wider shrink-0">Resultados</label>
                    <div className="flex gap-1.5">
                      {[10, 20, 30].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, limit: n }))}
                          className={`rounded-lg px-3 py-1 text-xs font-semibold border transition-all ${
                            form.limit === n
                              ? 'bg-accent text-white border-accent'
                              : 'bg-surface text-muted border-border hover:border-accent/40 hover:text-dark'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="flex gap-3 pt-2 border-t border-border">
                    <Button
                      variant="primary"
                      className="flex-1"
                      onClick={() => executeSearch()}
                      isLoading={loadingSearch}
                      disabled={!selectedResumeId || !hasSearchIntent}
                    >
                      <span className="flex items-center justify-center gap-2">
                        <Icon name="Search" size={15} strokeWidth={2.4} />
                        Buscar vagas
                      </span>
                    </Button>
                    {results && (
                      <button
                        type="button"
                        onClick={() => executeSearch({ bypassCache: true })}
                        disabled={loadingSearch}
                        className="shrink-0 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted hover:border-accent/40 hover:text-dark transition-colors disabled:opacity-40"
                        title="Nova busca (ignora cache)"
                      >
                        <Icon name="RefreshCw" size={15} strokeWidth={2.2} />
                      </button>
                    )}
                  </div>
                  {!hasSearchIntent && (
                    <p className="text-xs font-semibold text-warning">
                      Informe um cargo alvo ou selecione pelo menos uma skill para evitar uma busca ampla demais.
                    </p>
                  )}
                </>
              )}

            </div>
          </Card>

          {/* Banner: vagas salvas */}
          {favorites.size > 0 && !results && !loadingSearch && (
            <div className="flex items-start gap-3 rounded-2xl border border-warning/20 bg-warning/5 px-4 py-3 text-sm">
              <Icon name="Bookmark" size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-warning" />
              <p className="text-dark/70 leading-snug">
                Você tem <span className="font-semibold">{favorites.size} {favorites.size === 1 ? 'vaga salva' : 'vagas salvas'}</span> de buscas anteriores.
                {' '}Faça uma busca para ver se elas ainda aparecem.
              </p>
            </div>
          )}

          {/* Banner: resultados do cache carregados automaticamente */}
          {autoLoadedFromCache && resultsOrigin === 'cache' && results && !loadingSearch && (
            <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm">
              <Icon name="Clock" size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-sky-500" />
              <p className="text-sky-800 leading-snug">
                Mostrando <span className="font-semibold">{results.jobs.length} vagas</span> da sua última busca
                {lastSearchAt ? ` (${timeAgo(lastSearchAt)})` : ''}.{' '}
                <button
                  type="button"
                  onClick={() => executeSearch({ bypassCache: true })}
                  className="font-semibold underline underline-offset-2 hover:no-underline"
                >
                  Atualizar resultados
                </button>
                {' '}para ver oportunidades novas.
              </p>
            </div>
          )}

          {/* Loading da busca */}
            {loadingSearch && (
              <div className="flex flex-col items-center justify-center min-h-[420px] gap-4">
                <LoadingSpinner message="Buscando vagas..." />
              </div>
            )}

            {/* Resultados */}
            {results && !loadingSearch && (
              <>
                {/* Header de resultados */}
                <div className="rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-dark">
                        {filteredJobs.length !== results.jobs.length
                          ? <><span className="text-accent">{filteredJobs.length}</span>{' de '}{results.totalFound}</>
                          : <span className="text-accent">{results.totalFound}</span>}{' '}
                        {results.totalFound === 1 ? 'vaga encontrada' : 'vagas encontradas'}
                      </h2>
                      <p className="text-sm text-muted mt-0.5">
                        Ordenadas por aderência ao currículo selecionado.
                      </p>
                      {lastSearchAt && resultsOrigin === 'live' && (
                        <p className="text-xs text-muted mt-0.5" suppressHydrationWarning>
                          atualizado às {new Date(lastSearchAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {resultsOrigin === 'cache' && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-warning/20 bg-warning/10 px-3 py-1 text-xs font-bold text-warning">
                          <Icon name="Clock" size={12} strokeWidth={2.5} />
                          Cache {cacheExpiresIn !== null ? `· ${cacheExpiresIn} min` : ''}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => executeSearch({ bypassCache: true })}
                        disabled={loadingSearch}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted transition-colors hover:border-accent/40 hover:text-dark disabled:opacity-40"
                      >
                        <Icon name="RefreshCw" size={13} strokeWidth={2.2} />
                        Nova busca
                      </button>
                    </div>
                  </div>
                </div>

                {/* Toolbar: fontes (tabs) + ordenação */}
                <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-border">
                  {/* Tab "Todas" */}
                  <button
                    type="button"
                    onClick={() => { setSelectedSources([]); setCurrentPage(0); }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      selectedSources.length === 0
                        ? 'bg-accent text-white shadow-sm'
                        : 'text-muted hover:text-dark hover:bg-surface-muted'
                    }`}
                  >
                    Todas
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                      selectedSources.length === 0 ? 'bg-white/20' : 'bg-border'
                    }`}>
                      {results.jobs.length}
                    </span>
                  </button>
                  {/* Tabs por fonte */}
                  {results.sourcesUsed.map((source) => {
                    const count = results.jobs.filter(j => j.source === source).length;
                    const active = selectedSources.length === 1 && selectedSources[0] === source;
                    const sm = getSourceMeta(source);
                    return (
                      <button
                        key={source}
                        type="button"
                        onClick={() => toggleSource(source)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                          active
                            ? 'bg-accent text-white shadow-sm'
                            : 'text-muted hover:text-dark hover:bg-surface-muted'
                        }`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ background: active ? '#fff' : sm.color }}
                        />
                        {sm.label}
                        <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                          active ? 'bg-white/20' : 'bg-border'
                        }`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                  {/* Sort toggle — alinhado à direita */}
                  <div className="ml-auto flex items-center gap-0.5 border border-border rounded-lg p-0.5 bg-surface">
                    {(['match', 'date'] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => { setSortBy(val); setCurrentPage(0); }}
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition-all ${
                          sortBy === val
                            ? 'bg-accent text-white shadow-sm'
                            : 'text-muted hover:text-dark'
                        }`}
                      >
                        {val === 'match' ? 'Maior match' : 'Mais recentes'}
                      </button>
                    ))}
                  </div>
                </div>

                {emptyMessage ? (
                  <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface py-12 text-center px-6">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-warning/10 text-warning">
                      <Icon name="Search" size={24} strokeWidth={2} />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-lg font-bold text-dark">Nenhuma vaga encontrada</h3>
                      <p className="max-w-sm text-sm leading-relaxed text-muted">{emptyMessage}</p>
                    </div>
                  </div>
                ) : filteredJobs.length === 0 ? (
                  <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface py-10 text-center px-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-muted text-muted">
                      <Icon name="Search" size={22} strokeWidth={2} />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-bold text-dark">Nenhuma vaga nesta fonte</h3>
                      <p className="text-sm text-muted">Selecione outra fonte ou clique em &quot;Todas&quot; para ver todas.</p>
                    </div>
                  </div>
                ) : (() => {
                  const totalPages = Math.ceil(filteredJobs.length / ITEMS_PER_PAGE);
                  const pageJobs = filteredJobs.slice(currentPage * ITEMS_PER_PAGE, (currentPage + 1) * ITEMS_PER_PAGE);
                  return (
                    <>
                      <div className="space-y-4">
                        {pageJobs.map((job) => (
                          <ResultCard
                            key={`${job.url}-${job.source}-${job.title}`}
                            job={job}
                            onAnalyze={() => handleAnalyze(job)}
                            isFavorited={favorites.has(job.url)}
                            onToggleFavorite={() => toggleFavorite(job.url)}
                          />
                        ))}
                      </div>
                      {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-1 pt-2">
                          <button
                            type="button"
                            onClick={() => { setCurrentPage((p) => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                            disabled={currentPage === 0}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:border-accent/40 hover:text-dark disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <Icon name="ChevronLeft" size={14} strokeWidth={2.4} />
                          </button>
                          {buildPageNumbers(currentPage, totalPages).map((page, i) =>
                            page === 'ellipsis' ? (
                              <span key={`e-${i}`} className="flex h-8 w-6 items-center justify-center text-xs text-muted">…</span>
                            ) : (
                              <button
                                key={page}
                                type="button"
                                onClick={() => { setCurrentPage(page - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-semibold transition-all border ${
                                  currentPage === page - 1
                                    ? 'bg-accent text-white border-accent shadow-sm'
                                    : 'bg-surface text-muted border-border hover:border-accent/40 hover:text-dark'
                                }`}
                              >
                                {page}
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => { setCurrentPage((p) => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                            disabled={currentPage >= totalPages - 1}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:border-accent/40 hover:text-dark disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <Icon name="ChevronRight" size={14} strokeWidth={2.4} />
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </>
            )}

            {/* Erro de busca */}
            {searchError && !loadingSearch && (
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-danger/30 bg-danger/5 py-10 text-center px-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/10 text-danger">
                  <Icon name="AlertCircle" size={22} strokeWidth={2} />
                </div>
                <div className="space-y-1">
                  <h3 className="font-bold text-dark">Busca não concluída</h3>
                  <p className="text-sm text-muted leading-relaxed">{searchError}</p>
                </div>
                <Button variant="secondary" onClick={() => executeSearch()}>Tentar novamente</Button>
              </div>
            )}

            {/* Falhas parciais — aviso não bloqueante */}
            {results && (results.partialFailures?.length ?? 0) > 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/5 px-3.5 py-2.5 text-xs text-warning">
                <Icon name="AlertCircle" size={14} strokeWidth={2} className="mt-0.5 shrink-0" />
                <span>
                  <span className="font-bold">Falha parcial:</span>{' '}
                  {results.partialFailures.join(', ')} não respondeu a tempo. Os resultados das demais fontes foram preservados.
                </span>
              </div>
            )}

            {/* Source Runs — painel de debug */}
            {results?.sourceRuns && results.sourceRuns.length > 0 && (
              <details className="rounded-xl border border-border bg-surface-muted/50 text-xs">
                <summary className="cursor-pointer select-none px-3.5 py-2.5 font-mono font-semibold text-muted hover:text-dark transition-colors">
                  source_runs ({results.sourceRuns.length})
                </summary>
                <div className="overflow-x-auto px-3.5 pb-3">
                  <table className="w-full min-w-[480px] border-separate border-spacing-y-0.5 font-mono">
                    <thead>
                      <tr className="text-left text-[10px] uppercase tracking-wider text-muted/70">
                        <th className="py-1 pr-3">fonte</th>
                        <th className="py-1 pr-3">status</th>
                        <th className="py-1 pr-3">ms</th>
                        <th className="py-1 pr-3">raw</th>
                        <th className="py-1">erro</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.sourceRuns.map((run) => (
                        <tr key={run.source} className="text-[11px]">
                          <td className="py-0.5 pr-3 font-semibold text-dark">{run.source}</td>
                          <td className="py-0.5 pr-3">
                            <span className={`inline-block px-1.5 py-0.5 rounded font-bold ${
                              run.status === 'ok'      ? 'bg-success/10 text-success' :
                              run.status === 'empty'   ? 'bg-surface-muted text-muted' :
                              run.status === 'timeout' ? 'bg-warning/10 text-warning' :
                                                         'bg-danger/10 text-danger'
                            }`}>
                              {run.status}
                            </span>
                          </td>
                          <td className="py-0.5 pr-3 text-muted">{run.duration_ms ?? '—'}</td>
                          <td className="py-0.5 pr-3 text-muted">{run.raw_count ?? '—'}</td>
                          <td className="py-0.5 text-muted/70 max-w-[200px] truncate">{run.error ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
        </div>
      )}
    </div>
  );
}
