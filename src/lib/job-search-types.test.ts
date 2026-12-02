import { describe, expect, it } from 'vitest';
import type {
  JobSearchRequest,
  JobSearchResponse,
  SourceRunEntry,
} from '@/lib/types';

describe('JobSearchRequest', () => {
  it('accepts sources field as optional', () => {
    const req: JobSearchRequest = {
      targetTitle: 'Engenheiro',
      seniority: 'Pleno',
      skills: [],
      preferredLocations: [],
      remotePreference: 'any',
      languages: [],
      limit: 10,
    };
    expect(req.sources).toBeUndefined();

    const reqWithSources: JobSearchRequest = { ...req, sources: ['linkedin', 'gupy', 'greenhouse'] };
    expect(reqWithSources.sources).toHaveLength(3);
  });
});

describe('JobSearchResponse', () => {
  it('is valid without sourceRuns (backward compatibility)', () => {
    const res: JobSearchResponse = {
      jobs: [],
      totalFound: 0,
      sourcesUsed: [],
      partialFailures: [],
      cacheHit: false,
    };
    expect(res.sourceRuns).toBeUndefined();
  });

  it('accepts sourceRuns when present', () => {
    const run: SourceRunEntry = {
      source: 'gupy',
      status: 'ok',
      duration_ms: 842,
      raw_count: 12,
      failure_type: null,
      error: null,
    };
    const res: JobSearchResponse = {
      jobs: [],
      totalFound: 0,
      sourcesUsed: ['gupy'],
      partialFailures: [],
      cacheHit: false,
      sourceRuns: [run],
    };
    expect(res.sourceRuns).toHaveLength(1);
    expect(res.sourceRuns![0].source).toBe('gupy');
    expect(res.sourceRuns![0].status).toBe('ok');
    expect(res.sourceRuns![0].duration_ms).toBe(842);
  });

  it('handles failed and timeout source run statuses', () => {
    const runs: SourceRunEntry[] = [
      { source: 'remoteok', status: 'failed',  duration_ms: 200,  raw_count: null, failure_type: 'http_error', error: '503' },
      { source: 'lever',    status: 'timeout', duration_ms: 15000, raw_count: null, failure_type: 'timeout',   error: null },
      { source: 'ashby',    status: 'empty',   duration_ms: 310,  raw_count: 0,    failure_type: null,         error: null },
    ];

    const res: JobSearchResponse = {
      jobs: [],
      totalFound: 0,
      sourcesUsed: [],
      partialFailures: ['remoteok', 'lever'],
      cacheHit: false,
      sourceRuns: runs,
    };

    // empty não é falha parcial
    expect(res.partialFailures).not.toContain('ashby');
    // failed e timeout são falhas parciais
    expect(res.partialFailures).toContain('remoteok');
    expect(res.partialFailures).toContain('lever');
    // resultado não é null — busca não quebrou
    expect(res).not.toBeNull();
  });
});

describe('SourceRunEntry', () => {
  it('allows null on nullable fields', () => {
    const run: SourceRunEntry = {
      source: 'greenhouse',
      status: 'ok',
      duration_ms: null,
      raw_count: null,
      failure_type: null,
      error: null,
    };
    expect(run.duration_ms).toBeNull();
    expect(run.raw_count).toBeNull();
  });
});
