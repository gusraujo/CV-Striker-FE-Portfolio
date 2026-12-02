import type { JobSearchResponse, JobSearchResult, SourceRunEntry } from '@/lib/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeJobResult(raw: Record<string, any>): JobSearchResult {
  return {
    title:              raw.title              ?? '',
    company:            raw.company            ?? '',
    location:           raw.location           ?? '',
    url:                raw.url                ?? '',
    source:             raw.source             ?? '',
    postedAt:           raw.postedAt           ?? raw.posted_at           ?? null,
    description:        raw.description,
    descriptionSnippet: raw.descriptionSnippet ?? raw.description_snippet ?? '',
    employmentType:     raw.employmentType     ?? raw.employment_type     ?? '',
    seniority:          raw.seniority          ?? '',
    isRemote:           raw.isRemote           ?? raw.is_remote           ?? null,
    matchScore:         raw.matchScore         ?? raw.match_score         ?? 0,
    matchReasons:       raw.matchReasons       ?? raw.match_reasons       ?? [],
    matchGaps:          raw.matchGaps          ?? raw.match_gaps          ?? [],
    scoringMode:        raw.scoringMode        ?? raw.scoring_mode        ?? '',
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeJobSearchResponse(raw: Record<string, any>): JobSearchResponse {
  return {
    jobs:            (raw.jobs ?? []).map(normalizeJobResult),
    totalFound:      raw.totalFound      ?? raw.total_found      ?? 0,
    sourcesUsed:     raw.sourcesUsed     ?? raw.sources_used     ?? [],
    partialFailures: raw.partialFailures ?? raw.partial_failures ?? [],
    cacheHit:        raw.cacheHit        ?? raw.cache_hit        ?? false,
    sourceRuns:      (raw.sourceRuns     ?? raw.source_runs)     as SourceRunEntry[] | undefined,
  };
}
