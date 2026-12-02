import { Resume, Candidate, ResumeVariantData, JobSearchProfileInput, JobSearchRemotePreference, JobSearchResponse } from '@/lib/types';

export const JOB_SEARCH_CONTEXT_KEY = 'job-search-context:v1';
export const JOB_SEARCH_CACHE_STORAGE_KEY = 'job-search-cache:v1';
export const JOB_SEARCH_CACHE_TTL_MS = 15 * 60 * 1000;

export interface JobSearchContext {
  resumeId: string | null;
  targetTitle: string | null;
  createdAt: number;
}

export interface JobSearchCacheEntry {
  key: string;
  createdAt: number;
  expiresAt: number;
  resumeId: string;
  limit: number;
  response: JobSearchResponse;
}

type JobSearchCacheStore = Record<string, JobSearchCacheEntry>;

export function normalizeList(values: string[]): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
}

export function parseDelimitedInput(value: string): string[] {
  return normalizeList(
    value
      .split(/\r?\n|,/)
      .map((item) => item.trim()),
  );
}

export function stringifyDelimitedInput(values: string[]): string {
  return normalizeList(values).join(', ');
}

function inferTargetTitle(resume: Resume | Candidate | ResumeVariantData): string {
  return (
    resume.experiences.find((experience) => experience.role.trim())?.role?.trim() ??
    ''
  );
}

function inferSeniority(resume: Resume | Candidate | ResumeVariantData, targetTitle: string): string {
  const haystack = [targetTitle, resume.summary, ...resume.experiences.map((experience) => experience.role)]
    .join(' ')
    .toLowerCase();

  if (/\b(est[áa]gio|estagi[aá]ri[oa]|trainee)\b/.test(haystack)) return 'estágio';
  if (/\b(jr|junior|j[úu]nior)\b/.test(haystack)) return 'junior';
  if (/\b(pl|pleno)\b/.test(haystack)) return 'pleno';
  if (/\b(sr|senior|s[êe]nior)\b/.test(haystack)) return 'senior';
  if (/\b(lead|lider|l[íi]der|coordenador|gerente|head)\b/.test(haystack)) return 'liderança';
  return '';
}

export function buildInitialJobSearchProfile(
  resume: Resume | Candidate | ResumeVariantData,
  options?: {
    targetTitle?: string | null;
    preferredLocation?: string | null;
  },
): JobSearchProfileInput {
  const resolvedTargetTitle = options?.targetTitle?.trim() || inferTargetTitle(resume);
  const preferredLocation = options?.preferredLocation?.trim() || '';

  return {
    targetTitle: resolvedTargetTitle,
    seniority: inferSeniority(resume, resolvedTargetTitle),
    skills: normalizeList([
      ...resume.skills.technical,
      ...resume.skills.soft,
      ...resume.projects.flatMap((project) => project.technologies ?? []),
    ]).slice(0, 25),
    preferredLocations: preferredLocation ? [preferredLocation] : [],
    remotePreference: 'any',
    languages: normalizeList(
      resume.languages
        .map((language) => language.name.trim())
        .filter(Boolean),
    ),
  };
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

export function buildJobSearchCacheKey(
  resumeId: string,
  profile: JobSearchProfileInput,
  limit: number,
): string {
  return JSON.stringify({
    resumeId,
    targetTitle: normalizeText(profile.targetTitle),
    seniority: normalizeText(profile.seniority),
    skills: [...normalizeList(profile.skills)].map(normalizeText).sort(),
    preferredLocations: [...normalizeList(profile.preferredLocations)].map(normalizeText).sort(),
    remotePreference: profile.remotePreference,
    languages: [...normalizeList(profile.languages)].map(normalizeText).sort(),
    limit,
  });
}

function safeSessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage;
}

export function saveJobSearchContext(context: JobSearchContext): void {
  const storage = safeSessionStorage();
  if (!storage) return;
  storage.setItem(JOB_SEARCH_CONTEXT_KEY, JSON.stringify(context));
}

export function readJobSearchContext(): JobSearchContext | null {
  const storage = safeSessionStorage();
  if (!storage) return null;

  const raw = storage.getItem(JOB_SEARCH_CONTEXT_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as JobSearchContext;
  } catch {
    storage.removeItem(JOB_SEARCH_CONTEXT_KEY);
    return null;
  }
}

export function clearJobSearchContext(): void {
  const storage = safeSessionStorage();
  if (!storage) return;
  storage.removeItem(JOB_SEARCH_CONTEXT_KEY);
}

function readCacheStore(): JobSearchCacheStore {
  const storage = safeSessionStorage();
  if (!storage) return {};

  const raw = storage.getItem(JOB_SEARCH_CACHE_STORAGE_KEY);
  if (!raw) return {};

  try {
    return JSON.parse(raw) as JobSearchCacheStore;
  } catch {
    storage.removeItem(JOB_SEARCH_CACHE_STORAGE_KEY);
    return {};
  }
}

function writeCacheStore(store: JobSearchCacheStore): void {
  const storage = safeSessionStorage();
  if (!storage) return;
  storage.setItem(JOB_SEARCH_CACHE_STORAGE_KEY, JSON.stringify(store));
}

export function getCachedJobSearch(key: string): JobSearchCacheEntry | null {
  const store = readCacheStore();
  const now = Date.now();
  let changed = false;

  for (const [entryKey, entry] of Object.entries(store)) {
    if (!entry || entry.expiresAt <= now) {
      delete store[entryKey];
      changed = true;
    }
  }

  if (changed) {
    writeCacheStore(store);
  }

  return store[key] ?? null;
}

export function setCachedJobSearch(
  key: string,
  resumeId: string,
  limit: number,
  response: JobSearchResponse,
): JobSearchCacheEntry {
  const store = readCacheStore();
  const now = Date.now();

  const entry: JobSearchCacheEntry = {
    key,
    resumeId,
    limit,
    response,
    createdAt: now,
    expiresAt: now + JOB_SEARCH_CACHE_TTL_MS,
  };

  store[key] = entry;
  writeCacheStore(store);
  return entry;
}

export function minutesUntilCacheExpires(entry: JobSearchCacheEntry): number {
  const remaining = entry.expiresAt - Date.now();
  return Math.max(0, Math.ceil(remaining / 60000));
}

export const REMOTE_PREFERENCE_OPTIONS: Array<{ value: JobSearchRemotePreference; label: string }> = [
  { value: 'any', label: 'Qualquer formato' },
  { value: 'remote', label: 'Remoto' },
  { value: 'hybrid', label: 'Híbrido' },
  { value: 'onsite', label: 'Presencial' },
];
