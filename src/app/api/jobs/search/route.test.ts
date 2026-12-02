import { describe, expect, it } from 'vitest';
import { normalizeJobSearchResponse } from './normalize';

// ── normalizeJobSearchResponse ────────────────────────────────────────────────

describe('normalizeJobSearchResponse — snake_case input (new job hunter)', () => {
  const snakeResponse = {
    jobs: [
      {
        title: 'Engenheiro Backend',
        company: 'Acme',
        location: 'São Paulo, SP',
        url: 'https://example.com/job/1',
        source: 'gupy',
        posted_at: '2026-05-10',
        description_snippet: 'Trabalho com Node.js e PostgreSQL.',
        employment_type: 'CLT',
        seniority: 'Pleno',
        is_remote: true,
        match_score: 74,
        match_reasons: ['Node.js'],
        match_gaps: ['Kubernetes'],
        scoring_mode: 'profile',
      },
    ],
    total_found: 1,
    sources_used: ['gupy'],
    partial_failures: ['remoteok'],
    cache_hit: false,
    source_runs: [
      { source: 'gupy', status: 'ok', duration_ms: 500, raw_count: 1, failure_type: null, error: null },
      { source: 'remoteok', status: 'failed', duration_ms: null, raw_count: null, failure_type: 'http_error', error: '503' },
    ],
  };

  it('normalizes top-level fields', () => {
    const result = normalizeJobSearchResponse(snakeResponse);
    expect(result.totalFound).toBe(1);
    expect(result.sourcesUsed).toEqual(['gupy']);
    expect(result.partialFailures).toEqual(['remoteok']);
    expect(result.cacheHit).toBe(false);
    expect(result.sourceRuns).toHaveLength(2);
  });

  it('normalizes job-level fields', () => {
    const result = normalizeJobSearchResponse(snakeResponse);
    const job = result.jobs[0];
    expect(job.postedAt).toBe('2026-05-10');
    expect(job.descriptionSnippet).toBe('Trabalho com Node.js e PostgreSQL.');
    expect(job.employmentType).toBe('CLT');
    expect(job.isRemote).toBe(true);
    expect(job.matchScore).toBe(74);
    expect(job.matchReasons).toEqual(['Node.js']);
    expect(job.matchGaps).toEqual(['Kubernetes']);
    expect(job.scoringMode).toBe('profile');
  });
});

describe('normalizeJobSearchResponse — camelCase input (legacy backend)', () => {
  const camelResponse = {
    jobs: [
      {
        title: 'Dev Frontend',
        company: 'Startup',
        location: 'Remoto',
        url: 'https://example.com/job/2',
        source: 'linkedin',
        postedAt: '2026-05-15',
        descriptionSnippet: 'React e TypeScript.',
        employmentType: 'PJ',
        seniority: 'Sênior',
        isRemote: true,
        matchScore: 88,
        matchReasons: ['React'],
        matchGaps: [],
        scoringMode: 'profile',
      },
    ],
    totalFound: 1,
    sourcesUsed: ['linkedin'],
    partialFailures: [],
    cacheHit: true,
    sourceRuns: [],
  };

  it('passes camelCase fields through unchanged', () => {
    const result = normalizeJobSearchResponse(camelResponse);
    expect(result.totalFound).toBe(1);
    expect(result.sourcesUsed).toEqual(['linkedin']);
    expect(result.cacheHit).toBe(true);
    expect(result.jobs[0].postedAt).toBe('2026-05-15');
    expect(result.jobs[0].isRemote).toBe(true);
    expect(result.jobs[0].matchScore).toBe(88);
  });
});

describe('normalizeJobSearchResponse — empty/missing fields', () => {
  it('handles empty jobs array', () => {
    const result = normalizeJobSearchResponse({ jobs: [], total_found: 0, sources_used: [], partial_failures: [], cache_hit: false });
    expect(result.jobs).toHaveLength(0);
    expect(result.totalFound).toBe(0);
    expect(result.sourceRuns).toBeUndefined();
  });

  it('falls back to safe defaults when fields are missing', () => {
    const result = normalizeJobSearchResponse({});
    expect(result.jobs).toEqual([]);
    expect(result.totalFound).toBe(0);
    expect(result.sourcesUsed).toEqual([]);
    expect(result.partialFailures).toEqual([]);
    expect(result.cacheHit).toBe(false);
  });

  it('normalizes job with all-null optional fields', () => {
    const result = normalizeJobSearchResponse({
      jobs: [{
        title: 'Dev', company: 'X', location: '', url: '', source: 'demo',
        posted_at: null, is_remote: null,
        match_score: 0, match_reasons: [], match_gaps: [], scoring_mode: 'demo',
      }],
    });
    const job = result.jobs[0];
    expect(job.postedAt).toBeNull();
    expect(job.isRemote).toBeNull();
    expect(job.matchScore).toBe(0);
  });

  it('camelCase takes priority over snake_case when both present', () => {
    // Edge case: backend that sends both (shouldn't happen, but defensive)
    const result = normalizeJobSearchResponse({
      jobs: [{
        title: 'Dev', company: 'X', location: '', url: '', source: 'demo',
        postedAt: '2026-01-01', posted_at: '2020-01-01',  // camelCase wins
        isRemote: false, is_remote: true,
        matchScore: 90, match_score: 10,
        descriptionSnippet: 'camel', description_snippet: 'snake',
        employmentType: 'CLT', employment_type: 'PJ',
        matchReasons: ['A'], match_reasons: ['B'],
        matchGaps: [], match_gaps: ['C'],
        scoringMode: 'profile', scoring_mode: 'demo',
      }],
    });
    const job = result.jobs[0];
    expect(job.postedAt).toBe('2026-01-01');
    expect(job.isRemote).toBe(false);
    expect(job.matchScore).toBe(90);
    expect(job.descriptionSnippet).toBe('camel');
    expect(job.employmentType).toBe('CLT');
    expect(job.matchReasons).toEqual(['A']);
    expect(job.scoringMode).toBe('profile');
  });
});

describe('normalizeJobSearchResponse — isDemo detection', () => {
  it('detects demo via sourcesUsed (camelCase)', () => {
    const result = normalizeJobSearchResponse({ jobs: [], total_found: 0, sources_used: ['Demo'], partial_failures: [], cache_hit: false });
    const isDemo = result.sourcesUsed?.[0] === 'Demo';
    expect(isDemo).toBe(true);
  });

  it('detects demo via scoringMode on jobs', () => {
    const result = normalizeJobSearchResponse({
      jobs: [{ title: 'X', company: 'X', location: '', url: '', source: 'demo', scoring_mode: 'demo', match_score: 0, match_reasons: [], match_gaps: [] }],
      sources_used: ['Demo'],
    });
    const isDemo = result.jobs[0]?.scoringMode === 'demo';
    expect(isDemo).toBe(true);
  });
});
