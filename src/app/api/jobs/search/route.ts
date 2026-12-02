import type { NextRequest } from 'next/server';
import type { JobSearchRequest, JobSearchResponse, JobSearchResult, SourceRunEntry } from '@/lib/types';
import { normalizeJobSearchResponse } from './normalize';

const BACKEND_BASE_URL    = process.env.NEXT_PUBLIC_API_URL     ?? 'http://localhost:8080/api';
// Job Hunter service URL — chamado diretamente para buscas públicas (sem auth).
// Se não configurado, buscas públicas usam demo fallback.
const JOB_HUNTER_BASE_URL = process.env.JOB_HUNTER_BASE_URL ?? '';
// Chave de serviço para o Job Hunter (x-service-key header).
const JOB_HUNTER_SERVICE_KEY = process.env.JOB_HUNTER_SERVICE_KEY ?? '';

// ── Rate limiting ─────────────────────────────────────────────────────────────
// Sessões públicas (sem token): 3 buscas por hora rastreadas via cookie.
// Usuários autenticados passam direto (sem limite aqui — o backend limita).

const RL_COOKIE     = 'cvs_rl';
const RL_MAX        = 3;
const RL_WINDOW_MS  = 60 * 60 * 1000; // 1 hora

interface RLState { c: number; t: number }

function parseRL(cookieStr: string | null): RLState {
  if (!cookieStr) return { c: 0, t: Date.now() };
  const match = cookieStr.match(new RegExp(`(?:^|;\\s*)${RL_COOKIE}=([^;]+)`));
  if (!match) return { c: 0, t: Date.now() };
  try {
    return JSON.parse(Buffer.from(decodeURIComponent(match[1]), 'base64').toString()) as RLState;
  } catch { return { c: 0, t: Date.now() }; }
}

function buildRLCookie(state: RLState, maxAge: number): string {
  const val = encodeURIComponent(Buffer.from(JSON.stringify(state)).toString('base64'));
  return `${RL_COOKIE}=${val}; Path=/api/jobs/search; Max-Age=${maxAge}; SameSite=Lax; HttpOnly`;
}

function checkRateLimit(req: NextRequest): {
  allowed: boolean;
  searchesUsed: number;
  newState: RLState;
  maxAge: number;
} {
  const cookieStr = req.headers.get('cookie');
  // O token chega como cookie (setado pelo client via document.cookie), não como header
  const authToken = req.cookies.get('auth_token')?.value;

  // Usuário autenticado: sem rate limit nessa camada
  if (authToken) {
    return { allowed: true, searchesUsed: 0, newState: { c: 0, t: Date.now() }, maxAge: 3600 };
  }

  const state = parseRL(cookieStr);
  const now   = Date.now();
  const windowExpired = now - state.t > RL_WINDOW_MS;

  const current: RLState = windowExpired
    ? { c: 0, t: now }
    : { c: state.c, t: state.t };

  const remaining = RL_WINDOW_MS - (now - current.t);
  const maxAge    = Math.max(60, Math.floor(remaining / 1000));

  if (current.c >= RL_MAX) {
    return { allowed: false, searchesUsed: current.c, newState: current, maxAge };
  }

  const next: RLState = { c: current.c + 1, t: current.t };
  return { allowed: true, searchesUsed: next.c, newState: next, maxAge };
}

// ── Job Hunter request adapter ────────────────────────────────────────────────
// Transforma o JobSearchRequest (camelCase, flat) para o SearchRequest do job hunter
// (snake_case, com profile aninhado + user_id obrigatório).

function toJobHunterRequest(body: JobSearchRequest): Record<string, unknown> {
  return {
    user_id: 'public',
    profile: {
      target_title:       body.targetTitle       ?? null,
      seniority:          body.seniority         ?? null,
      skills:             body.skills            ?? [],
      preferred_locations: body.preferredLocations ?? [],
      remote_preference:  body.remotePreference  ?? 'any',
      languages:          body.languages         ?? [],
    },
    limit:   body.limit   ?? 10,
    sources: body.sources ?? null,
  };
}

// ── Demo jobs ─────────────────────────────────────────────────────────────────

const DEMO_JOBS: JobSearchResult[] = [
  {
    title: 'Desenvolvedor(a) Full Stack Pleno',
    company: 'Nubank',
    location: 'São Paulo, SP (Híbrido)',
    url: 'https://boards.greenhouse.io/nubank',
    source: 'LinkedIn',
    postedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    descriptionSnippet: 'Buscamos um(a) desenvolvedor(a) Full Stack para integrar nosso time de engenharia. Você irá trabalhar com Kotlin no backend e React no frontend, participando de decisões arquiteturais e colaborando com times de produto e design.',
    employmentType: 'CLT',
    seniority: 'Pleno',
    isRemote: false,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'Engenheiro(a) de Software Backend Sênior',
    company: 'iFood',
    location: 'Campinas, SP (Remoto)',
    url: 'https://careers.ifood.com.br',
    source: 'Gupy',
    postedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    descriptionSnippet: 'Faça parte do time que alimenta o Brasil. Estamos procurando engenheiros(as) sênior com experiência em Java/Spring Boot, Kafka e microsserviços para trabalhar em sistemas de alta escala.',
    employmentType: 'CLT',
    seniority: 'Sênior',
    isRemote: true,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'Analista de Dados Júnior',
    company: 'Magazine Luiza',
    location: 'São Paulo, SP (Presencial)',
    url: 'https://careers.magazineluiza.com.br',
    source: 'Vagas.com',
    postedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    descriptionSnippet: 'Oportunidade para analista de dados júnior atuar com SQL, Power BI e Python para geração de insights e dashboards estratégicos para o time de marketplace.',
    employmentType: 'CLT',
    seniority: 'Júnior',
    isRemote: false,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'Product Manager — Fintech',
    company: 'PicPay',
    location: 'São Paulo, SP (Híbrido)',
    url: 'https://jobs.picpay.com',
    source: 'LinkedIn',
    postedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    descriptionSnippet: 'Buscamos um(a) PM com experiência em produto digital e pagamentos para liderar squads autônomas focadas em crescimento de usuários e novos produtos financeiros.',
    employmentType: 'CLT',
    seniority: 'Pleno',
    isRemote: false,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'DevOps Engineer',
    company: 'Totvs',
    location: 'São Paulo, SP (Remoto)',
    url: 'https://jobs.totvs.com.br',
    source: 'InfoJobs',
    postedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    descriptionSnippet: 'Procuramos engenheiro(a) DevOps para trabalhar com Kubernetes, Terraform e pipelines CI/CD no GCP. Experiência com observabilidade (Prometheus, Grafana) é diferencial.',
    employmentType: 'CLT',
    seniority: 'Pleno',
    isRemote: true,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'UX Designer Sênior',
    company: 'Itaú Unibanco',
    location: 'São Paulo, SP (Híbrido)',
    url: 'https://carreiras.itau.com.br',
    source: 'Gupy',
    postedAt: new Date(Date.now() - 6 * 86400000).toISOString(),
    descriptionSnippet: 'Design de experiências para milhões de clientes. Buscamos designer sênior com domínio de Figma, design system e pesquisa com usuário para atuar em produtos de banking digital.',
    employmentType: 'CLT',
    seniority: 'Sênior',
    isRemote: false,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'Desenvolvedor(a) Mobile React Native',
    company: 'Grupo Boticário',
    location: 'Curitiba, PR (Remoto)',
    url: 'https://careers.grupoboticar.com',
    source: 'LinkedIn',
    postedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
    descriptionSnippet: 'Oportunidade para dev mobile com React Native para desenvolvimento de apps de beleza com milhões de usuários ativos. Experiência com performance e integração de APIs REST é essencial.',
    employmentType: 'CLT',
    seniority: 'Pleno',
    isRemote: true,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'Gerente de Marketing Digital',
    company: 'RD Station',
    location: 'Florianópolis, SC (Híbrido)',
    url: 'https://jobs.rdstation.com',
    source: 'InfoJobs',
    postedAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    descriptionSnippet: 'Lidere estratégias de marketing digital B2B, incluindo SEO, SEM, automação de marketing e geração de demanda. Experiência prévia em SaaS é obrigatória.',
    employmentType: 'CLT',
    seniority: 'Sênior',
    isRemote: false,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'Cientista de Dados',
    company: 'Mercado Livre',
    location: 'São Paulo, SP (Remoto)',
    url: 'https://jobs.mercadolibre.com',
    source: 'Remotive',
    postedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    descriptionSnippet: 'Utilizando Python, Spark e modelos de ML, você irá criar soluções que impactam o maior ecossistema de comércio da América Latina. Experiência com dados em larga escala é requisito.',
    employmentType: 'CLT',
    seniority: 'Pleno',
    isRemote: true,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'Desenvolvedor(a) Frontend React',
    company: 'Cloudwalk',
    location: 'São Paulo, SP (Remoto)',
    url: 'https://cloudwalk.io/jobs',
    source: 'RemoteOK',
    postedAt: new Date().toISOString(),
    descriptionSnippet: 'Buscamos dev frontend com sólido conhecimento em React, TypeScript e Tailwind para construir interfaces de pagamentos e produtos fintech usados por lojistas de todo o Brasil.',
    employmentType: 'CLT',
    seniority: 'Pleno',
    isRemote: true,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
];

function buildDemoResponse(body: JobSearchRequest): JobSearchResponse {
  const titleQuery     = (body.targetTitle ?? '').toLowerCase();
  const seniorityQuery = (body.seniority ?? '').toLowerCase();

  let filtered = DEMO_JOBS;

  if (titleQuery) {
    const match = filtered.filter(
      (j) =>
        j.title.toLowerCase().includes(titleQuery) ||
        j.descriptionSnippet.toLowerCase().includes(titleQuery) ||
        j.company.toLowerCase().includes(titleQuery),
    );
    if (match.length > 0) filtered = match;
  }

  if (seniorityQuery && seniorityQuery !== 'qualquer') {
    const match = filtered.filter((j) =>
      j.seniority.toLowerCase().includes(seniorityQuery),
    );
    if (match.length > 0) filtered = match;
  }

  if (body.remotePreference && body.remotePreference !== 'any') {
    const match = filtered.filter((j) => {
      if (body.remotePreference === 'remote') return j.isRemote === true;
      if (body.remotePreference === 'onsite') return j.isRemote === false;
      return true;
    });
    if (match.length > 0) filtered = match;
  }

  return {
    jobs: filtered.slice(0, body.limit ?? 10),
    totalFound: filtered.length,
    sourcesUsed: ['Demo'],
    partialFailures: [],
    cacheHit: false,
    sourceRuns: [],
  };
}

// ── Structured logging (Grafana / Loki ingestion) ────────────────────────────

function logSearchEvent(params: {
  query: string;
  seniority: string;
  remotePreference: string;
  cacheHit: boolean;
  resultCount: number;
  isDemo: boolean;
  isAuthenticated: boolean;
  sourcesUsed: string[];
  partialFailures: string[];
  sourceRuns: SourceRunEntry[];
  durationMs: number;
  searchesUsed: number;
}) {
  // JSON estruturado coletado pelo GCP Cloud Logging / Loki
  console.log(JSON.stringify({
    event:           'job_search',
    severity:        'INFO',
    timestamp:       new Date().toISOString(),
    ...params,
  }));
}

// ── Route handler ─────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const t0 = Date.now();

  let body: JobSearchRequest;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  // Rate limit check
  const rl = checkRateLimit(req);
  const setCookieHeader = buildRLCookie(rl.newState, rl.maxAge);

  if (!rl.allowed) {
    return Response.json(
      { error: 'rate_limited', searchesUsed: rl.searchesUsed, limit: RL_MAX },
      {
        status: 429,
        headers: {
          'Set-Cookie': setCookieHeader,
          'X-RateLimit-Limit':     String(RL_MAX),
          'X-RateLimit-Remaining': '0',
        },
      },
    );
  }

  const authToken = req.cookies.get('auth_token')?.value;
  const isAuthenticated = Boolean(authToken);

  let data: JobSearchResponse;

  if (isAuthenticated) {
    // ── Autenticado: CV Striker backend com scoring personalizado ──────────────
    try {
      const res = await fetch(`${BACKEND_BASE_URL}/jobs/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20_000),
      });
      data = res.ok
        ? normalizeJobSearchResponse(await res.json())
        : buildDemoResponse(body);
    } catch {
      data = buildDemoResponse(body);
    }
  } else {
    // ── Público: Job Hunter service diretamente (sem auth) ────────────────────
    if (JOB_HUNTER_BASE_URL && JOB_HUNTER_SERVICE_KEY) {
      try {
        const res = await fetch(`${JOB_HUNTER_BASE_URL}/jobs/search`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-service-key': JOB_HUNTER_SERVICE_KEY,
          },
          body: JSON.stringify(toJobHunterRequest(body)),
          signal: AbortSignal.timeout(20_000),
        });
        const parsed = res.ok ? normalizeJobSearchResponse(await res.json()) : null;
        // Retorna resultado real mesmo que vazio — só usa demo se a chamada falhou
        data = parsed ?? buildDemoResponse(body);
      } catch {
        data = buildDemoResponse(body);
      }
    } else {
      // JOB_HUNTER_BASE_URL não configurado → demo
      data = buildDemoResponse(body);
    }
  }
  const isDemo = data.sourcesUsed?.[0] === 'Demo' || data.jobs[0]?.scoringMode === 'demo';

  // Emite log estruturado para Grafana/Loki
  logSearchEvent({
    query:            body.targetTitle ?? '',
    seniority:        body.seniority ?? '',
    remotePreference: body.remotePreference ?? 'any',
    cacheHit:         data.cacheHit ?? false,
    resultCount:      data.jobs.length,
    isDemo,
    isAuthenticated,
    sourcesUsed:      data.sourcesUsed ?? [],
    partialFailures:  data.partialFailures ?? [],
    sourceRuns:       data.sourceRuns ?? [],
    durationMs:       Date.now() - t0,
    searchesUsed:     rl.newState.c,
  });

  return Response.json(data, {
    headers: {
      'Set-Cookie': setCookieHeader,
      'X-RateLimit-Limit':     String(RL_MAX),
      'X-RateLimit-Remaining': String(Math.max(0, RL_MAX - rl.newState.c)),
      'X-RateLimit-Used':      String(rl.newState.c),
    },
  });
}
