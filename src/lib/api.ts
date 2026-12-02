import {
  Candidate,
  Job,
  JobSearchRequest,
  JobSearchResponse,
  MatchRecord,
  MatchPreviewResponse,
  MatchRecordResponse,
  ResumeVariant,
  ResumeVariantInput,
  ResumeVariantSummary,
  CheckoutSessionResponse,
  PlanLimitError,
  AnalysisInProgressError,
  UserProfile,
  ResumeListItem,
  Resume,
  SkillGroup,
  LinkedInSnapshotResponse,
  LinkedInAnalysisResponse,
  LinkedInAnalysisSummaryResponse,
  CvProfile,
  CvProfileInput,
  CvRankResult,
  CvSyncDiff,
  CvTranslateRequest,
  ResumeVariantData,
} from '@/lib/types';
import { getHttpErrorMessage } from '@/lib/error-messages';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly reason?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// --- Public auth endpoints ---

export async function authLogin(email: string, password: string, turnstileToken: string): Promise<string> {
  const res = await safeFetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, turnstileToken }),
  });
  const data = await handleResponse<{ token: string }>(res, {
    redirectOnUnauthorized: false,
    statusMessages: {
      400: 'E-mail ou senha invÃ¡lidos. Verifique e tente novamente.',
      401: 'E-mail ou senha invÃ¡lidos. Verifique e tente novamente.',
    },
  });
  return data.token;
}

export interface RegisterResult {
  email: string;
  message: string;
  confirmationRequired: boolean;
}

export async function authRegister(name: string, email: string, password: string, turnstileToken: string): Promise<RegisterResult> {
  const res = await safeFetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, turnstileToken }),
  });
  return handleResponse<RegisterResult>(res, {
    redirectOnUnauthorized: false,
    statusMessages: {
      409: 'Este e-mail jÃ¡ estÃ¡ cadastrado.',
    },
    fallbackMessage: 'NÃ£o foi possÃ­vel criar sua conta agora.',
  });
}

export async function authConfirmEmail(token: string): Promise<string> {
  const res = await safeFetch(`${BASE_URL}/auth/confirm-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  const data = await handleResponse<{ token: string }>(res, {
    redirectOnUnauthorized: false,
    statusMessages: {
      400: 'NÃ£o foi possÃ­vel confirmar este link. Ele pode ter expirado ou jÃ¡ ter sido usado.',
      404: 'NÃ£o foi possÃ­vel confirmar este link. Ele pode ter expirado ou jÃ¡ ter sido usado.',
      409: 'NÃ£o foi possÃ­vel confirmar este link. Ele pode ter expirado ou jÃ¡ ter sido usado.',
    },
    fallbackMessage: 'NÃ£o foi possÃ­vel confirmar seu e-mail agora.',
  });
  return data.token;
}

export async function authResendConfirmation(email: string, turnstileToken: string): Promise<void> {
  const res = await safeFetch(`${BASE_URL}/auth/resend-confirmation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, turnstileToken }),
  });
  await handleResponse<void>(res, {
    redirectOnUnauthorized: false,
    fallbackMessage: 'NÃ£o foi possÃ­vel reenviar o e-mail de confirmaÃ§Ã£o agora.',
  });
}

export async function authGoogle(idToken: string): Promise<string> {
  const res = await safeFetch(`${BASE_URL}/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  const data = await handleResponse<{ token: string }>(res, {
    redirectOnUnauthorized: false,
    fallbackMessage: 'NÃ£o foi possÃ­vel entrar com Google agora.',
  });
  return data.token;
}

export async function authForgotPassword(email: string, turnstileToken: string): Promise<void> {
  const res = await safeFetch(`${BASE_URL}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, turnstileToken }),
  });
  await handleResponse<void>(res, {
    redirectOnUnauthorized: false,
    fallbackMessage: 'NÃ£o foi possÃ­vel solicitar a redefiniÃ§Ã£o de senha agora.',
  });
}

export async function authResetPassword(token: string, newPassword: string): Promise<void> {
  const res = await safeFetch(`${BASE_URL}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, newPassword }),
  });
  await handleResponse<void>(res, {
    redirectOnUnauthorized: false,
    statusMessages: {
      400: 'NÃ£o foi possÃ­vel redefinir sua senha com este link.',
      404: 'NÃ£o foi possÃ­vel redefinir sua senha com este link.',
    },
    fallbackMessage: 'NÃ£o foi possÃ­vel redefinir sua senha agora.',
  });
}

// --- Auth header ---

function getToken(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(/(?:^|; )auth_token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : '';
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getToken();
  const base: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  return { ...base, ...extra };
}

// --- Fetch + response helpers ---

async function safeFetch(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (err) {
    if (err instanceof TypeError) {
      throw new ApiError(503, getHttpErrorMessage(503));
    }
    throw err;
  }
}

type HandleResponseOptions = {
  redirectOnUnauthorized?: boolean;
  fallbackMessage?: string;
  statusMessages?: Partial<Record<number, string>>;
};

async function handleResponse<T>(res: Response, options?: HandleResponseOptions): Promise<T> {
  const redirectOnUnauthorized = options?.redirectOnUnauthorized ?? true;
  if (!res.ok) {
    if (redirectOnUnauthorized && res.status === 401 && typeof document !== 'undefined') {
      document.cookie = 'auth_token=; Max-Age=0; path=/';
      window.location.href = '/login';
      return new Promise(() => {}); // suspende enquanto redireciona
    }
    const problem = await res.clone().json().catch(() => null) as { reason?: string } | null;
    const entitlementMessages: Record<string, string> = {
      PRO_REQUIRED: 'Este recurso é exclusivo do plano Pro.',
      MONTHLY_RESUME_AI_LIMIT_REACHED: 'Você atingiu seu limite mensal de melhorias de currículo com IA.',
    };
    throw new ApiError(
      res.status,
      entitlementMessages[problem?.reason ?? '']
        ?? options?.statusMessages?.[res.status]
        ?? getHttpErrorMessage(res.status, options?.fallbackMessage),
      problem?.reason,
    );
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

function profileToPersonalInfo(profile: UserProfile | null | undefined) {
  return {
    name: profile?.name ?? '',
    email: profile?.email ?? '',
    phone: profile?.phone ?? '',
    location: [profile?.city, profile?.state].filter(Boolean).join(', '),
    linkedin: profile?.linkedin ?? '',
    github: profile?.github ?? '',
  };
}

async function buildResumeVariantFallback(matchId: string, resumeId: string): Promise<ResumeVariant> {
  const [resume, profile] = await Promise.all([
    getResume(resumeId),
    getMyProfile().catch(() => null),
  ]);

  return {
    id: resume.id,
    matchId,
    personalInfo: profileToPersonalInfo(profile),
    summary: resume.summary,
    skills: resume.skills,
    experiences: resume.experiences,
    education: resume.education,
    certifications: resume.certifications,
    awards: [],
    languages: resume.languages,
    projects: resume.projects,
    createdAt: resume.createdAt,
    updatedAt: resume.updatedAt,
  };
}

// --- Candidates (extract â€” demo) ---

export async function extractCandidate(input: File | string): Promise<Candidate> {
  if (input instanceof File) {
    const form = new FormData();
    form.append('file', input);
    const res = await safeFetch(`${BASE_URL}/candidates/me/extract`, {
      method: 'POST',
      headers: authHeaders(),
      body: form,
    });
    return handleResponse<Candidate>(res);
  }
  const res = await safeFetch(`${BASE_URL}/candidates/me/extract`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(input),
  });
  return handleResponse<Candidate>(res);
}

export async function extractCandidateFromLinkedIn(url: string): Promise<Candidate> {
  const res = await safeFetch(`${BASE_URL}/candidates/me/extract/linkedin`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ url }),
  });
  return handleResponse<Candidate>(res);
}

export async function createMyCandidateFromLinkedIn(url: string, label?: string): Promise<Candidate> {
  const res = await safeFetch(`${BASE_URL}/candidates/me/linkedin`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ url, label: label ?? null }),
  });
  return handleResponse<Candidate>(res);
}

// --- Candidates /me ---

export async function getMyCandidates(): Promise<Candidate[]> {
  const res = await safeFetch(`${BASE_URL}/candidates/me`, { headers: authHeaders() });
  return handleResponse<Candidate[]>(res);
}

/** @deprecated Use getMyCandidates() */
export async function getMyCandidate(): Promise<Candidate> {
  const list = await getMyCandidates();
  if (list.length === 0) throw new ApiError(404, 'Recurso nÃ£o encontrado.');
  return list[0];
}

export async function createMyCandidate(input: File | string, label?: string): Promise<Candidate> {
  const labelParam = label ? `?label=${encodeURIComponent(label)}` : '';
  if (input instanceof File) {
    const form = new FormData();
    form.append('file', input);
    const res = await safeFetch(`${BASE_URL}/candidates/me${labelParam}`, {
      method: 'POST',
      headers: authHeaders(),
      body: form,
    });
    return handleResponse<Candidate>(res);
  }
  const res = await safeFetch(`${BASE_URL}/candidates/me${labelParam}`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(input),
  });
  return handleResponse<Candidate>(res);
}

export async function updateMyCandidate(candidateId: string, data: Omit<Candidate, 'id'>): Promise<Candidate> {
  const res = await safeFetch(`${BASE_URL}/candidates/me/${candidateId}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  return handleResponse<Candidate>(res);
}

export async function deleteMyCandidate(candidateId: string): Promise<void> {
  const res = await safeFetch(`${BASE_URL}/candidates/me/${candidateId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return handleResponse<void>(res);
}

export async function createMyCandidateFromForm(
  data: Omit<Candidate, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'rawCvText' | 'cvParseabilityHints'>,
  label?: string,
): Promise<Candidate> {
  const labelParam = label ? `?label=${encodeURIComponent(label)}` : '';
  const res = await safeFetch(`${BASE_URL}/candidates/me${labelParam}`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  return handleResponse<Candidate>(res);
}

// --- Candidates CRUD (admin) ---

export async function getCandidates(): Promise<Candidate[]> {
  const res = await safeFetch(`${BASE_URL}/candidates`, { headers: authHeaders() });
  return handleResponse<Candidate[]>(res);
}

export async function getCandidate(id: string): Promise<Candidate> {
  const res = await safeFetch(`${BASE_URL}/candidates/${id}`, { headers: authHeaders() });
  return handleResponse<Candidate>(res);
}

export async function updateCandidate(id: string, data: Omit<Candidate, 'id'>): Promise<Candidate> {
  const res = await safeFetch(`${BASE_URL}/candidates/${id}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  return handleResponse<Candidate>(res);
}

export async function deleteCandidate(id: string): Promise<void> {
  const res = await safeFetch(`${BASE_URL}/candidates/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return handleResponse<void>(res);
}

// --- Jobs ---

export async function extractJob(text: string): Promise<Job> {
  const res = await safeFetch(`${BASE_URL}/jobs/extract`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(text),
  });
  return handleResponse<Job>(res);
}

export async function searchJobs(request: JobSearchRequest): Promise<JobSearchResponse> {
  const res = await safeFetch(`${BASE_URL}/jobs/search`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(request),
  });
  return handleResponse<JobSearchResponse>(res, { redirectOnUnauthorized: false });
}

// --- Match ---

export async function postMatchPreview(resumeId: string, jobDescription: string): Promise<MatchPreviewResponse> {
  const res = await safeFetch(`${BASE_URL}/match/preview`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ resumeId, jobDescription }),
  });
  return handleResponse<MatchPreviewResponse>(res);
}

export async function postMatch(resumeId: string, jobDescription: string, preAnalysis?: MatchPreviewResponse | null, cvProfileId?: string | null): Promise<MatchRecordResponse> {
  const res = await safeFetch(`${BASE_URL}/match`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      resumeId: cvProfileId ? null : resumeId,
      cvProfileId: cvProfileId ?? null,
      jobDescription,
      preAnalysis: preAnalysis ?? null,
    }),
  });
  if (res.status === 402) {
    throw new PlanLimitError('Você atingiu o limite do seu plano. Faça upgrade para continuar analisando.');
  }
  if (res.status === 429) {
    throw new AnalysisInProgressError();
  }
  return handleResponse<MatchRecordResponse>(res);
}

export async function getMyMatchHistory(): Promise<MatchRecord[]> {
  const res = await safeFetch(`${BASE_URL}/match/history`, { headers: authHeaders() });
  return handleResponse<MatchRecord[]>(res);
}

export async function getMatchById(matchId: string): Promise<MatchRecordResponse> {
  const res = await safeFetch(`${BASE_URL}/match/${matchId}`, { headers: authHeaders() });
  return handleResponse<MatchRecordResponse>(res);
}

export async function getCandidateResumeVariants(candidateId: string): Promise<ResumeVariantSummary[]> {
  const res = await safeFetch(`${BASE_URL}/candidates/me/${candidateId}/resume-variants`, {
    headers: authHeaders(),
  });
  return handleResponse<ResumeVariantSummary[]>(res);
}

export async function getMatchResume(matchId: string): Promise<ResumeVariant> {
  const res = await safeFetch(`${BASE_URL}/match/${matchId}/resume`, { headers: authHeaders() });
  try {
    return await handleResponse<ResumeVariant>(res);
  } catch (error) {
    if (error instanceof ApiError && error.status !== 401 && error.status !== 403) {
      const record = await getMatchById(matchId).catch(() => null);
      if (record?.resumeId) {
        return buildResumeVariantFallback(matchId, record.resumeId);
      }
    }
    throw error;
  }
}

export async function updateMatchResume(matchId: string, data: ResumeVariantInput): Promise<ResumeVariant> {
  const res = await safeFetch(`${BASE_URL}/match/${matchId}/resume`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  return handleResponse<ResumeVariant>(res);
}

export async function updateMatchImprovedResume(matchId: string, data: ResumeVariantInput): Promise<ResumeVariant> {
  const res = await safeFetch(`${BASE_URL}/match/${matchId}/resume/improved`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  return handleResponse<ResumeVariant>(res);
}

export async function improveResume(matchId: string, regenerate = false): Promise<ResumeVariant> {
  const res = await safeFetch(`${BASE_URL}/match/${matchId}/resume/improve`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ regenerate }),
  });
  return handleResponse<ResumeVariant>(res);
}

export async function addKeywordsToMatch(matchId: string, keywords: string[]): Promise<ResumeVariant> {
  const res = await safeFetch(`${BASE_URL}/match/${matchId}/keywords/add`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ keywords }),
  });
  return handleResponse<ResumeVariant>(res, {
    statusMessages: {
      409: 'Essas keywords já foram adicionadas a esta versão do currículo.',
    },
    fallbackMessage: 'Não foi possível adicionar as keywords agora.',
  });
}

export async function rewriteResume(matchId: string): Promise<ResumeVariant> {
  const res = await safeFetch(`${BASE_URL}/match/${matchId}/resume/rewrite`, {
    method: 'POST',
    headers: authHeaders(),
  });
  return handleResponse<ResumeVariant>(res);
}

export async function translateResume(
  matchId: string,
  targetLanguage: 'EN' | 'ES',
  regenerate = false,
): Promise<ResumeVariant> {
  const res = await safeFetch(`${BASE_URL}/match/${matchId}/resume/translate`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ targetLanguage, regenerate }),
  });
  return handleResponse<ResumeVariant>(res);
}

// --- Subscription checkout ---

export async function purchaseProMonthlySubscription(
  successUrl: string,
  cancelUrl: string,
): Promise<CheckoutSessionResponse> {
  const res = await safeFetch(`${BASE_URL}/subscriptions/checkout/pro-monthly`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ successUrl, cancelUrl }),
  });
  return handleResponse<CheckoutSessionResponse>(res, {
    fallbackMessage: 'Não foi possível iniciar a assinatura mensal.',
  });
}

// --- UserProfile ---

export async function getMyProfile(): Promise<UserProfile> {
  const res = await safeFetch(`${BASE_URL}/profile/me`, { headers: authHeaders() });
  return handleResponse<UserProfile>(res);
}

export async function updateMyProfile(data: Partial<UserProfile>): Promise<UserProfile> {
  const res = await safeFetch(`${BASE_URL}/profile/me`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  return handleResponse<UserProfile>(res);
}

// --- Resumes ---

export async function getMyResumes(): Promise<ResumeListItem[]> {
  const res = await safeFetch(`${BASE_URL}/resumes`, { headers: authHeaders() });
  return handleResponse<ResumeListItem[]>(res);
}

export async function getResume(id: string): Promise<Resume> {
  const res = await safeFetch(`${BASE_URL}/resumes/${id}`, { headers: authHeaders() });
  return handleResponse<Resume>(res);
}

export async function importResumeFromPdf(resumeId: string, file: File): Promise<Partial<Resume>> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await safeFetch(`${BASE_URL}/resumes/${resumeId}/import-pdf`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  });
  return handleResponse<Partial<Resume>>(res, {
    statusMessages: {
      400: 'Envie um arquivo PDF válido para importar o currículo.',
      422: 'Não conseguimos extrair informações suficientes desse PDF. Ele pode ser uma imagem escaneada ou ter um layout difícil para leitura automática.',
    },
    fallbackMessage: 'Não foi possível importar o PDF agora.',
  });
}

export async function importLinkedInProfileFromPdf(file: File): Promise<Partial<Resume>> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await safeFetch(`${BASE_URL}/linkedin/me/snapshot/extract-pdf`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  });
  return handleResponse<Partial<Resume>>(res, {
    statusMessages: {
      400: 'Não foi possível ler esse PDF do LinkedIn. Verifique o arquivo e tente novamente.',
      422: 'Não conseguimos extrair informações suficientes desse PDF do LinkedIn. Exporte outro PDF com texto selecionável e tente novamente.',
    },
    fallbackMessage: 'Não foi possível importar o PDF do LinkedIn agora.',
  });
}

export async function importLinkedInSnapshotFromPdf(file: File): Promise<LinkedInSnapshotResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await safeFetch(`${BASE_URL}/linkedin/me/snapshot/import-pdf`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  });
  return handleResponse<LinkedInSnapshotResponse>(res, {
    statusMessages: {
      400: 'Não foi possível importar esse PDF do LinkedIn. Verifique o arquivo e tente novamente.',
      422: 'Não conseguimos extrair informações suficientes desse PDF do LinkedIn. Exporte outro PDF com texto selecionável e tente novamente.',
    },
    fallbackMessage: 'Não foi possível importar o perfil do LinkedIn agora.',
  });
}

export async function createResume(
  data: Omit<Resume, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
): Promise<Resume> {
  const res = await safeFetch(`${BASE_URL}/resumes`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  return handleResponse<Resume>(res);
}

export async function updateResume(id: string, data: Partial<Resume>): Promise<Resume> {
  const res = await safeFetch(`${BASE_URL}/resumes/${id}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  return handleResponse<Resume>(res);
}

export async function deleteResume(id: string): Promise<void> {
  const res = await safeFetch(`${BASE_URL}/resumes/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return handleResponse<void>(res);
}

export async function organizeResumeSkills(
  resumeId: string,
  context?: string,
): Promise<SkillGroup[]> {
  const res = await safeFetch(`${BASE_URL}/resumes/${resumeId}/organize-skills`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ context: context ?? null }),
  });
  return handleResponse<SkillGroup[]>(res);
}

// --- LinkedIn ---

export async function getLinkedInSnapshot(): Promise<LinkedInSnapshotResponse> {
  const res = await safeFetch(`${BASE_URL}/linkedin/me/snapshot`, { headers: authHeaders() });
  return handleResponse<LinkedInSnapshotResponse>(res);
}

export async function importLinkedInFromUrl(url: string): Promise<LinkedInSnapshotResponse> {
  const res = await safeFetch(`${BASE_URL}/linkedin/me/snapshot/import-url`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ url }),
  });
  return handleResponse<LinkedInSnapshotResponse>(res, {
    statusMessages: {
      400: 'Não foi possível importar esse perfil agora. Verifique o link e tente novamente.',
      422: 'Não foi possível importar esse perfil agora. Tente usar PDF ou currículo.',
    },
    fallbackMessage: 'Não foi possível importar esse perfil do LinkedIn agora.',
  });
}

export async function importLinkedInFromText(profileText: string): Promise<LinkedInSnapshotResponse> {
  const res = await safeFetch(`${BASE_URL}/linkedin/me/snapshot/import-text`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'text/plain' }),
    body: profileText,
  });
  return handleResponse<LinkedInSnapshotResponse>(res, {
    statusMessages: {
      400: 'Não foi possível processar o texto do perfil. Revise o conteúdo e tente novamente.',
      422: 'Não foi possível processar o texto do perfil. Revise o conteúdo e tente novamente.',
    },
    fallbackMessage: 'Não foi possível importar o perfil manualmente agora.',
  });
}

export async function importLinkedInFromResume(resumeId: string): Promise<LinkedInSnapshotResponse> {
  const res = await safeFetch(`${BASE_URL}/linkedin/me/snapshot/import-resume/${resumeId}`, {
    method: 'POST',
    headers: authHeaders(),
  });
  return handleResponse<LinkedInSnapshotResponse>(res, {
    statusMessages: {
      400: 'Não foi possível montar o perfil com esse currículo. Revise os dados e tente novamente.',
      422: 'Não foi possível montar o perfil com esse currículo. Revise os dados e tente novamente.',
    },
    fallbackMessage: 'Não foi possível importar seu LinkedIn a partir do currículo agora.',
  });
}

// ── Biblioteca de Currículos ─────────────────────────────────────────────────

const DEFAULT_CV_AREA = 'Outro';
const DEFAULT_CV_SENIORITY = 'Nao informado';
const DEFAULT_CV_LANG = 'PT_BR';

function emptyResumeVariantData(): ResumeVariantData {
  return {
    summary: '',
    skills: { technical: [], soft: [] },
    experiences: [],
    education: [],
    certifications: [],
    awards: [],
    languages: [],
    projects: [],
  };
}

function buildCvProfilePayload(data: Partial<CvProfileInput>, current?: CvProfile | null): CvProfileInput {
  return {
    name: data.name ?? current?.name ?? 'Curriculo',
    targetRole: data.targetRole ?? current?.targetRole ?? '',
    area: data.area ?? current?.area ?? DEFAULT_CV_AREA,
    seniority: data.seniority ?? current?.seniority ?? DEFAULT_CV_SENIORITY,
    priorityKeywords: data.priorityKeywords ?? current?.priorityKeywords ?? [],
    lang: data.lang ?? current?.lang ?? DEFAULT_CV_LANG,
    templateId: data.templateId ?? current?.templateId ?? null,
    colorId: data.colorId ?? current?.colorId ?? null,
    resumeData: data.resumeData ?? current?.resumeData ?? emptyResumeVariantData(),
    profileType: data.profileType ?? current?.profileType,
    baseProfileId: data.baseProfileId ?? current?.baseProfileId ?? null,
    status: data.status ?? current?.status,
    sourceResumeId: data.sourceResumeId ?? current?.sourceResumeId ?? null,
    isPrimary: data.isPrimary ?? current?.isPrimary,
  };
}

type BackendCvRankItem = {
  cvProfileId: string;
  name: string;
  targetRole: string | null;
  score: number;
  matchedKeywords?: string[];
  missingKeywords?: string[];
  boostApplied?: boolean;
  explanation?: string | null;
  archived?: boolean;
  isOutdated?: boolean;
};

type BackendCvRankResponse = {
  recommended: BackendCvRankItem | null;
  alternatives?: BackendCvRankItem[];
};

function toCvRankResult(item: BackendCvRankItem): CvRankResult {
  return {
    cvProfileId: item.cvProfileId,
    name: item.name,
    targetRole: item.targetRole,
    area: null,
    score: item.score,
    matchedKeywords: item.matchedKeywords ?? [],
    missingKeywords: item.missingKeywords ?? [],
    explanation: item.explanation ?? 'Esse curriculo parece ter aderencia com a vaga informada.',
    boostApplied: item.boostApplied,
    archived: item.archived,
    isOutdated: item.isOutdated,
  };
}

export async function getCvProfiles(): Promise<CvProfile[]> {
  try {
    const res = await safeFetch(`${BASE_URL}/cv-profiles`, { headers: authHeaders() });
    if (!res.ok) return [];
    return res.json() as Promise<CvProfile[]>;
  } catch {
    return [];
  }
}

export async function getCvProfilesOrThrow(): Promise<CvProfile[]> {
  const res = await safeFetch(`${BASE_URL}/cv-profiles`, { headers: authHeaders() });
  return handleResponse<CvProfile[]>(res, { fallbackMessage: 'Não foi possível carregar seus currículos.' });
}

export async function createCvProfile(data: CvProfileInput): Promise<CvProfile> {
  const res = await safeFetch(`${BASE_URL}/cv-profiles`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(buildCvProfilePayload(data)),
  });
  return handleResponse<CvProfile>(res, {
    statusMessages: {
      403: 'Você atingiu o limite de currículos do seu plano.',
      422: 'Preencha todos os campos obrigatórios antes de salvar.',
    },
    fallbackMessage: 'Não foi possível criar o currículo.',
  });
}

export async function getCvProfile(id: string): Promise<CvProfile> {
  const profiles = await getCvProfiles();
  const profile = profiles.find((item) => item.id === id);
  if (!profile) throw new ApiError(404, 'Curriculo nao encontrado.');
  return profile;
}

export async function updateCvProfile(id: string, data: Partial<CvProfileInput>): Promise<CvProfile> {
  const current = await getCvProfile(id).catch(() => null);
  const res = await safeFetch(`${BASE_URL}/cv-profiles/${id}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(buildCvProfilePayload(data, current)),
  });
  return handleResponse<CvProfile>(res, { fallbackMessage: 'Não foi possível salvar as alterações.' });
}

export async function duplicateCvProfile(id: string): Promise<CvProfile> {
  const res = await safeFetch(`${BASE_URL}/cv-profiles/${id}/duplicate`, {
    method: 'POST',
    headers: authHeaders(),
  });
  return handleResponse<CvProfile>(res, {
    statusMessages: { 403: 'Você atingiu o limite de currículos do seu plano.' },
    fallbackMessage: 'Não foi possível duplicar o currículo.',
  });
}

export async function importCvBaseFromPdf(
  file: File,
  options?: { baseProfileId?: string | null },
): Promise<{ profile: CvProfile; resumeId: string }> {
  let resume: Awaited<ReturnType<typeof createResume>>;

  try {
    resume = await createResume({
      name: file.name.replace(/\.pdf$/i, ''),
      templateId: null,
      summary: '',
      skills: { technical: [], soft: [] },
      experiences: [],
      education: [],
      certifications: [],
      languages: [],
      projects: [],
    });
  } catch {
    throw new Error('Não foi possível criar o rascunho do currículo. Tente novamente.');
  }

  try {
    const extracted = await importResumeFromPdf(resume.id, file);
    await updateResume(resume.id, extracted);
  } catch (err) {
    await deleteResume(resume.id).catch(() => {});
    if (err instanceof ApiError && err.status === 503) {
      throw new Error('O serviço de extração de PDF está indisponível. Tente em instantes ou crie o currículo manualmente.');
    }
    throw err;
  }

  const baseProfileId = options?.baseProfileId ?? null;

  try {
    const profile = await createCvProfile({
      name: resume.name,
      targetRole: '',
      area: 'Outro',
      seniority: 'Pleno',
      priorityKeywords: [],
      lang: 'PT_BR',
      sourceResumeId: resume.id,
      ...(baseProfileId ? { profileType: 'VARIANT' as const, baseProfileId } : {}),
    });
    return { profile, resumeId: resume.id };
  } catch (err) {
    await deleteResume(resume.id).catch(() => {});
    throw err;
  }
}

export async function linkResumeToProfile(id: string): Promise<string> {
  const res = await safeFetch(`${BASE_URL}/cv-profiles/${id}/link-resume`, {
    method: 'POST',
    headers: authHeaders(),
  });
  const data = await handleResponse<{ resumeId: string }>(res, {
    statusMessages: { 422: 'Este perfil não tem dados de currículo para criar um editor.' },
    fallbackMessage: 'Não foi possível vincular o editor ao currículo.',
  });
  return data.resumeId;
}

export interface SubscriptionUsage {
  variantsUsed: number;
  variantsLimit: number;
  unlimited: boolean;
  tier: string;
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  graceUntil: string | null;
  subscriptionsEnabled: boolean;
  resumeAiImprovementsUsed: number;
  resumeAiImprovementsLimit: number;
  resumeAiImprovementsResetAt: string | null;
  linkedinOptimizationEnabled: boolean;
  translationsEnabled: boolean;
}

export async function getSubscriptionUsage(): Promise<SubscriptionUsage> {
  const res = await safeFetch(`${BASE_URL}/subscriptions/me`, { headers: authHeaders() });
  return handleResponse(res, { fallbackMessage: 'Não foi possível carregar o uso do plano.' });
}

export async function createBillingPortal(returnUrl: string): Promise<string> {
  const res = await safeFetch(`${BASE_URL}/subscriptions/portal`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ successUrl: returnUrl, cancelUrl: returnUrl }),
  });
  const data = await handleResponse<{ url: string }>(res, {
    statusMessages: { 422: 'Nenhuma assinatura ativa encontrada.' },
    fallbackMessage: 'Não foi possível abrir o portal de assinaturas.',
  });
  return data.url;
}

export async function translateCvProfile(baseProfileId: string, data: CvTranslateRequest): Promise<CvProfile> {
  const res = await safeFetch(`${BASE_URL}/cv-profiles/${baseProfileId}/translate`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  return handleResponse<CvProfile>(res, { fallbackMessage: 'Não foi possível criar a variação traduzida.' });
}

export async function retranslateCvProfile(id: string): Promise<CvProfile> {
  const res = await safeFetch(`${BASE_URL}/cv-profiles/${id}/retranslate`, {
    method: 'POST',
    headers: authHeaders(),
  });
  return handleResponse<CvProfile>(res, { fallbackMessage: 'Não foi possível retraduzir o currículo.' });
}

export async function archiveCvProfile(id: string): Promise<void> {
  const res = await safeFetch(`${BASE_URL}/cv-profiles/${id}/archive`, {
    method: 'PATCH',
    headers: authHeaders(),
  });
  await handleResponse<void>(res, {
    statusMessages: { 409: 'Você precisa ter ao menos um currículo ativo.' },
    fallbackMessage: 'Não foi possível arquivar o currículo.',
  });
}

export async function setPrimaryCvProfile(id: string): Promise<void> {
  const res = await safeFetch(`${BASE_URL}/cv-profiles/${id}/set-primary`, {
    method: 'PATCH',
    headers: authHeaders(),
  });
  await handleResponse<void>(res, { fallbackMessage: 'Não foi possível definir o currículo base.' });
}

export async function rankCvProfiles(jobDescription: string): Promise<CvRankResult[]> {
  const res = await safeFetch(`${BASE_URL}/cv-profiles/rank`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ jobDescription }),
  });
  const data = await handleResponse<BackendCvRankResponse>(res, { fallbackMessage: 'Não foi possível rankear os currículos.' });
  return [
    ...(data.recommended ? [data.recommended] : []),
    ...(data.alternatives ?? []),
  ]
    .filter((item) => !item.archived)
    .map(toCvRankResult);
}

export async function syncCvProfileWithBase(id: string, fields: string[], dryRun?: boolean): Promise<CvSyncDiff | void> {
  const res = await safeFetch(`${BASE_URL}/cv-profiles/${id}/sync-base${dryRun ? '?dryRun=true' : ''}`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ fields }),
  });
  if (dryRun) return handleResponse<CvSyncDiff>(res);
  return handleResponse<void>(res);
}

function normalizeArray<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

function normalizeText(value: string | null | undefined): string {
  return typeof value === 'string' ? value : '';
}

function normalizeScore(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function normalizeLinkedInAnalysisResponse(response: LinkedInAnalysisResponse): LinkedInAnalysisResponse {
  const result = response.result ?? ({} as LinkedInAnalysisResponse['result']);

  return {
    ...response,
    result: {
      ...result,
      overallScore: normalizeScore(result.overallScore),
      discoverabilityScore: normalizeScore(result.discoverabilityScore),
      positioningScore: normalizeScore(result.positioningScore),
      completenessScore: normalizeScore(result.completenessScore),
      headlineAnalysis: normalizeText(result.headlineAnalysis),
      aboutAnalysis: normalizeText(result.aboutAnalysis),
      experienceAnalysis: normalizeText(result.experienceAnalysis),
      skillsAnalysis: normalizeText(result.skillsAnalysis),
      strengths: normalizeArray(result.strengths),
      weaknesses: normalizeArray(result.weaknesses),
      priorityActions: normalizeArray(result.priorityActions),
      keywordGaps: normalizeArray(result.keywordGaps),
      rewrittenHeadline: normalizeText(result.rewrittenHeadline),
      rewrittenAbout: normalizeText(result.rewrittenAbout),
      rewrittenExperienceBullets: normalizeArray(result.rewrittenExperienceBullets),
      recommendedSkills: normalizeArray(result.recommendedSkills),
      recruiterSummary: normalizeText(result.recruiterSummary),
      senioritySignals: normalizeArray(result.senioritySignals),
      authorityIndicators: normalizeArray(result.authorityIndicators),
      experienceBreakdown: normalizeArray(result.experienceBreakdown),
    },
  };
}

export async function analyzeLinkedInProfile(): Promise<LinkedInAnalysisResponse> {
  const res = await safeFetch(`${BASE_URL}/linkedin/me/analyze`, {
    method: 'POST',
    headers: authHeaders(),
  });
  return normalizeLinkedInAnalysisResponse(await handleResponse<LinkedInAnalysisResponse>(res));
}

export async function reevaluateLinkedInProfile(): Promise<LinkedInAnalysisResponse> {
  const res = await safeFetch(`${BASE_URL}/linkedin/me/analyses/reevaluate`, {
    method: 'POST',
    headers: authHeaders(),
  });
  return normalizeLinkedInAnalysisResponse(await handleResponse<LinkedInAnalysisResponse>(res));
}

export async function getLinkedInLatestAnalysis(): Promise<LinkedInAnalysisResponse> {
  const res = await safeFetch(`${BASE_URL}/linkedin/me/analyses/latest`, { headers: authHeaders() });
  return normalizeLinkedInAnalysisResponse(await handleResponse<LinkedInAnalysisResponse>(res));
}

export async function getLinkedInAnalysis(analysisId: string): Promise<LinkedInAnalysisResponse> {
  const res = await safeFetch(`${BASE_URL}/linkedin/me/analyses/${analysisId}`, { headers: authHeaders() });
  return normalizeLinkedInAnalysisResponse(await handleResponse<LinkedInAnalysisResponse>(res));
}

export async function listLinkedInAnalyses(): Promise<LinkedInAnalysisSummaryResponse[]> {
  const res = await safeFetch(`${BASE_URL}/linkedin/me/analyses`, { headers: authHeaders() });
  return handleResponse<LinkedInAnalysisSummaryResponse[]>(res);
}

// ── Job Favorites (TODO: backend) ─────────────────────────────────────────────
// Quando o backend implementar persistência de vagas favoritas, substituir a
// lógica de localStorage em vagas/page.tsx por estas funções.
// Contrato esperado:
//   GET  /users/me/job-favorites           → string[]  (lista de URLs salvas)
//   POST /users/me/job-favorites           → void      (body: { url: string })
//   DELETE /users/me/job-favorites/:url    → void
//
// export async function getJobFavorites(): Promise<string[]> {
//   const res = await safeFetch(`${BASE_URL}/users/me/job-favorites`, { headers: authHeaders() });
//   return handleResponse<string[]>(res);
// }
//
// export async function addJobFavorite(url: string): Promise<void> {
//   const res = await safeFetch(`${BASE_URL}/users/me/job-favorites`, {
//     method: 'POST',
//     headers: authHeaders({ 'Content-Type': 'application/json' }),
//     body: JSON.stringify({ url }),
//   });
//   return handleResponse<void>(res);
// }
//
// export async function removeJobFavorite(url: string): Promise<void> {
//   const res = await safeFetch(
//     `${BASE_URL}/users/me/job-favorites/${encodeURIComponent(url)}`,
//     { method: 'DELETE', headers: authHeaders() },
//   );
//   return handleResponse<void>(res);
// }
