// Backend-aligned types for ATS Optimizer

export type LanguageLevel = 'BASICO' | 'INTERMEDIARIO' | 'AVANCADO' | 'FLUENTE' | 'NATIVO';

export interface Language {
  name: string;
  level: LanguageLevel | null;
}

export interface PersonalInfo {
  name: string;
  title?: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
}

export interface Experience {
  company: string;
  role: string;
  startMonth: string;
  startYear: string;
  endMonth: string;
  endYear: string;
  description: string[];
  technologies: string[];
}

export interface Education {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startMonth: string;
  startYear: string;
  endMonth: string;
  endYear: string;
}

export interface Project {
  name: string;
  description: string;
  technologies?: string[];
}

export interface Skills {
  technical: string[];
  soft: string[];
}

export interface SkillGroup {
  id: string;
  name: string;
  skills: string[];
}

export interface CvParseabilityHints {
  score: number;
  warnings: string[];
}

export interface Candidate {
  id: string | null;
  personalInfo: PersonalInfo;
  summary: string;
  skills: Skills;
  experiences: Experience[];
  education: Education[];
  certifications: string[];
  awards: string[];
  languages: Language[];
  projects: Project[];
  rawCvText?: string;
  cvParseabilityHints?: CvParseabilityHints;
  label?: string | null;
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Company {
  name: string;
  industry: string;
  techStack: string[];
  cultureKeywords: string[];
  coreValues: string[];
  companySize: string;
  companyStage: string;
  productType: string;
}

export interface Role {
  jobTitle: string;
  department: string;
  seniority: string;
  yearsExperience: string;
  employmentType: string;
  location: string;
  remotePolicy: string;
}

export interface Requirements {
  responsibilities: string[];
  requiredSkills: string[];
  niceToHaveSkills: string[];
  technologies: string[];
  educationRequirements: string[];
  languages: string[];
  experienceRequirements: string[];
}

export interface EvaluationCriteria {
  mustHave: string[];
  strongPlus: string[];
  dealBreakers: string[];
}

export interface Job {
  company: Company;
  role: Role;
  requirements: Requirements;
  evaluationCriteria: EvaluationCriteria;
}

export type JobSearchRemotePreference = 'remote' | 'hybrid' | 'onsite' | 'any';

export interface JobSearchProfileInput {
  targetTitle: string;
  seniority: string;
  skills: string[];
  preferredLocations: string[];
  remotePreference: JobSearchRemotePreference;
  languages: string[];
}

export interface JobSearchRequest extends JobSearchProfileInput {
  limit: number;
  /** Fontes a consultar. Se omitido, o backend usa o default configurado. */
  sources?: string[];
}

export interface SourceRunEntry {
  source: string;
  /** 'ok' | 'empty' | 'failed' | 'timeout' */
  status: string;
  duration_ms: number | null;
  raw_count: number | null;
  failure_type: string | null;
  error: string | null;
}

export interface JobSearchResult {
  title: string;
  company: string;
  location: string;
  url: string;
  source: string;
  postedAt: string | null;
  description?: string;
  descriptionSnippet: string;
  employmentType: string;
  seniority: string;
  isRemote: boolean | null;
  matchScore: number;
  matchReasons: string[];
  matchGaps: string[];
  scoringMode: string;
}

export interface JobSearchResponse {
  jobs: JobSearchResult[];
  totalFound: number;
  sourcesUsed: string[];
  partialFailures: string[];
  cacheHit: boolean;
  /** Detalhe por fonte. Opcional — pode vir ausente em versões antigas do backend. */
  sourceRuns?: SourceRunEntry[];
}

export interface ScoreCategory {
  score: number;
  matched: string[];
  missing: string[];
}

export interface ContentQuality {
  score: number;
  hasQuantifiedAchievements: boolean;
  usesActionVerbs: boolean;
  improvements: string[];
}

export interface SeniorityMatch {
  score: number;
  requiredYears: number;
  estimatedYears: number;
  level: string;
}

export interface ScoreBreakdown {
  atsScore: number;
  qualityScore: number;
  experienceScore: number;
  keywordsFound: number;
  totalKeywords: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  achievementRatio: number;
  actionVerbRatio: number;
  parseabilityScore: number;
  completenessScore: number;
  seniorityAlignment: 'acima' | 'alinhado' | 'abaixo';
  totalExperienceMonths: number;
  requiredExperienceMonths: number;
  extractedTechSkills?: string[];
  extractedSoftSkills?: string[];
  penaltyFactor?: number;
  penaltyReason?: string | null;
  achievementExamples?: string[];
  missingActionVerbExamples?: string[];
  detectedSections?: string[];
  missingSections?: string[];
  weakSections?: string[];
}

export interface SemanticSkillMatch {
  cvSkill: string;
  jobRequirement: string;
  similarity: number;
  isExactMatch: boolean;
}

export interface SemanticMatchResult {
  skillsSemanticScore: number;
  experienceSemanticScore: number;
  educationSemanticScore: number;
  matchedSkills: SemanticSkillMatch[];
  unmatchedRequiredSkills: string[];
  unmatchedNiceToHave: string[];
}

export interface ImprovementOpportunity {
  title: string;
  description: string;
  impact: 'ALTA' | 'MEDIA' | 'BAIXA';
  category: 'ATS' | 'FORMATO' | 'CONTEUDO' | 'EXPERIENCIA';
  priority: number;
  confidence: number;
  reason: string;
  evidence: string[];
}

export interface SectionAnalysis {
  skills: string;
  experience: string;
  format: string;
  narrative: string;
}

export interface ExperienceMatchBreakdown {
  role: string;
  company: string;
  impactLevel: 'FRACO' | 'MEDIO' | 'FORTE';
  relevanceToJob: string;
  whatToImprove: string[];
  suggestedRewrite: string;
}

export interface MatchResult {
  overallScore: number;
  atsScore: number;
  skills: ScoreCategory;
  experience: ScoreCategory;
  education: ScoreCategory;
  languages: ScoreCategory;
  mustHave: ScoreCategory;
  dealBreakers: string[];
  suggestions: string[];
  verdict?: string;
  keywordGaps?: string[];
  parseabilityScore?: number;
  completenessScore?: number;
  contentQuality?: ContentQuality;
  seniorityMatch?: SeniorityMatch;
  semanticMatch?: SemanticMatchResult;
  scoreBreakdown?: ScoreBreakdown;
  scoreDrivers?: string[];
  blockingReasons?: string[];
  analysisConfidence?: number;
  improvementOpportunities?: ImprovementOpportunity[];
  executiveDiagnosis?: string;
  sectionAnalysis?: SectionAnalysis;
  experienceBreakdown?: ExperienceMatchBreakdown[];
  recruiterSummary?: string;
  atsReading?: string;
  nextStepNudge?: string;
}

export type MatchStatus = 'CURRENT' | 'STALE' | 'PENDING' | 'FAILED';


/** Summary returned by GET /match/history/{candidateId} */
export interface MatchRecord {
  matchId: string;
  candidateId: string | null;
  resumeId: string | null;
  cvProfileId?: string | null;
  cvProfileName?: string | null;
  jobTitle: string;
  companyName: string;
  overallScore: number;
  atsScore: number;
  status: MatchStatus;
  analyzedAt: string;
  updatedAt: string;
  keywordsAdded: boolean;
}

/** Full response from POST /match, POST /match/{id}/rerun, GET /match/{id} */
export interface MatchRecordResponse extends MatchRecord {
  result: MatchResult;
  cached?: boolean;
  originalMatchId?: string;
  pipelineVersion?: string;
}

export interface ApiError {
  detail: string;
}

// --- Resume Variant ---

export type ResumeLanguage = 'PT_BR' | 'EN' | 'ES';

export const RESUME_LANGUAGE_LABELS: Record<ResumeLanguage, string> = {
  PT_BR: 'Português (BR)',
  EN: 'Inglês',
  ES: 'Espanhol',
};

/** Content-only fields shared between original and improved variants */
export interface ResumeVariantData {
  summary: string;
  skills: Skills;
  experiences: Experience[];
  education: Education[];
  certifications: string[];
  awards: string[];
  languages: Language[];
  projects: Project[];
}

export interface ResumeVariant {
  id: string;
  matchId: string;
  personalInfo: PersonalInfo;
  summary: string;
  skills: Skills;
  experiences: Experience[];
  education: Education[];
  certifications: string[];
  awards: string[];
  languages: Language[];
  projects: Project[];
  createdAt: string;
  updatedAt: string;
  improvedData?: ResumeVariantData;
  improvedAt?: string;
  variantType?: 'ORIGINAL' | 'IMPROVED' | 'TRANSLATED';
  targetLanguage?: ResumeLanguage;
}

export type ResumeVariantInput = Omit<ResumeVariant, 'id' | 'matchId' | 'personalInfo' | 'createdAt' | 'updatedAt' | 'improvedData' | 'improvedAt'>;

export interface ResumeVariantSummary {
  variantId: string;
  matchId: string;
  candidateId: string;
  jobTitle: string | null;
  companyName: string | null;
  overallScore: number;
  atsScore: number;
  updatedAt: string;
}

// --- Auth ---

export interface AuthUser {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
  hasProfile: boolean;
}

// --- Checkout ---

export interface CheckoutSessionResponse {
  sessionId: string;
  url: string;
}

export class PlanLimitError extends Error {
  constructor(detail: string) {
    super(detail);
    this.name = 'PlanLimitError';
  }
}

export class AnalysisInProgressError extends Error {
  constructor(detail?: string) {
    super(detail ?? 'Análise já em andamento para este currículo e vaga. Aguarde a conclusão anterior.');
    this.name = 'AnalysisInProgressError';
  }
}

// --- ATS Preview ---

export interface MatchPreviewResponse {
  estimatedScore: number;
  keywordsFound: string[];
  keywordsMissing: string[];
  matchPercentage: number;
  tokenCount: number;
  recommendation: 'PROCEED' | 'LOW_MATCH';
}

// --- Admin ---

export interface UserAdminResponse {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  active: boolean;
  createdAt: string;
  matchCount: number;
}

export interface MetricsResponse {
  totalUsers: number;
  activeUsers: number;
  totalCandidates: number;
  totalMatches: number;
  avgOverallScore: number;
  matchesLastWeek: number;
}

// --- UserProfile ---

export interface UserProfile {
  id: string;
  userId: string;
  name: string;
  email: string | null;
  phone: string;
  city: string;
  state: string;
  linkedin: string;
  github: string;
  portfolio: string;
  createdAt: string;
  updatedAt: string;
}

// --- LinkedIn ---

export type LinkedInSnapshotSource = 'SCRAPING' | 'EXPORT' | 'MANUAL' | 'RESUME';

export interface LinkedInSnapshotResponse {
  id: string;
  profileUrl: string | null;
  source: LinkedInSnapshotSource;
  rawTextLength: number;
  rawText: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LinkedInExperienceBreakdown {
  company: string;
  role: string;
  seniorityPerceived: string;
  impactLevel: 'FRACO' | 'MÉDIO' | 'FORTE';
  hasMetrics: boolean;
  improvements: string[];
  rewrittenSummary: string;
}

export interface LinkedInAnalysisResult {
  overallScore: number;
  discoverabilityScore: number;
  positioningScore: number;
  completenessScore: number;
  headlineAnalysis: string;
  aboutAnalysis: string;
  experienceAnalysis: string;
  skillsAnalysis: string;
  strengths: string[];
  weaknesses?: string[] | null;
  priorityActions: string[];
  keywordGaps: string[];
  rewrittenHeadline: string;
  rewrittenAbout: string;
  rewrittenExperienceBullets: string[];
  recommendedSkills: string[];
  recruiterSummary: string;
  // deep analysis (nullable — only present in analyses from updated prompt)
  careerProgressionAnalysis?: string | null;
  narrativeConsistency?: string | null;
  targetRoleSignal?: string | null;
  senioritySignals?: string[] | null;
  authorityIndicators?: string[] | null;
  experienceBreakdown?: LinkedInExperienceBreakdown[] | null;
}

export interface LinkedInAnalysisResponse {
  id: string;
  snapshotId: string;
  parentAnalysisId: string | null;
  isReevaluation: boolean;
  result: LinkedInAnalysisResult;
  createdAt: string;
}

export interface LinkedInAnalysisSummaryResponse {
  id: string;
  snapshotId: string;
  parentAnalysisId: string | null;
  isReevaluation: boolean;
  overallScore: number;
  createdAt: string;
}

// --- CvProfile ---

export type CvProfileType = 'BASE' | 'VARIANT';
export type CvProfileStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
export type CvArea = string;
export type CvSeniority = string;
export type CvProfileLang = ResumeLanguage;

export const CV_SENIORITY_LABELS: Record<string, string> = {
  ESTAGIARIO: 'Estágio',
  JUNIOR: 'Júnior',
  PLENO: 'Pleno',
  SENIOR: 'Sênior',
  ESPECIALISTA: 'Especialista/Staff',
  LIDERANCA: 'Liderança',
};

export function getCvSeniorityLabel(value: string | null | undefined): string {
  if (!value) return '';
  return CV_SENIORITY_LABELS[value as CvSeniority] ?? value;
}

export const CV_AREAS = [
  'Engenharia de Software',
  'Dados & IA',
  'Produto',
  'Design',
  'Marketing',
  'Vendas',
  'Financeiro',
  'RH',
  'Outro',
] as const;

export type CvDerivationType = 'MANUAL' | 'TRANSLATED';

export interface CvTranslateRequest {
  name: string;
  targetLang: 'EN' | 'ES';
}

export interface CvProfileListItem {
  id: string;
  userId: string;
  profileType: CvProfileType;
  derivationType?: CvDerivationType;
  baseProfileId: string | null;
  status: CvProfileStatus;
  sourceResumeId: string | null;
  name: string;
  targetRole: string | null;
  area: string | null;
  seniority: CvSeniority | string | null;
  priorityKeywords: string[];
  isPrimary: boolean;
  lang: ResumeLanguage;
  templateId: string | null;
  colorId: string | null;
  baseVersion: number;
  syncedBaseVersion: number;
  isOutdated: boolean;
  outdatedFields?: string[];
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CvProfile extends CvProfileListItem {
  resumeData: ResumeVariantData | null;
  archivedAt?: string | null;
}

export interface CvProfileInput {
  name: string;
  targetRole: string | null;
  area: string | null;
  seniority: string | null;
  priorityKeywords: string[];
  lang?: ResumeLanguage;
  templateId?: string | null;
  colorId?: string | null;
  resumeData?: ResumeVariantData | null;
  profileType?: CvProfileType;
  baseProfileId?: string | null;
  status?: CvProfileStatus;
  sourceResumeId?: string | null;
  isPrimary?: boolean;
}

export interface CvDeriveRequest {
  baseProfileId: string;
  name: string;
  targetRole: string;
  area?: string | null;
  seniority?: string | null;
  priorityKeywords?: string[];
  lang?: ResumeLanguage;
}

export interface CvSyncDiff {
  fields?: string[];
  before: Partial<ResumeVariantData>;
  after: Partial<ResumeVariantData>;
  dryRun?: boolean;
  syncedBaseVersion?: number;
}

export interface CvRankResult {
  cvProfileId: string;
  name: string;
  targetRole: string | null;
  area: string | null;
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  explanation: string;
  boostApplied?: boolean;
  archived?: boolean;
  isOutdated?: boolean;
}

export interface CvRankResponse {
  recommended: CvRankResult | null;
  alternatives: CvRankResult[];
  cached?: boolean;
}

export class VariantLimitReachedError extends Error {
  variantsUsed: number;
  variantsLimit: number;
  constructor(detail: string, variantsUsed: number, variantsLimit: number) {
    super(detail);
    this.name = 'VariantLimitReachedError';
    this.variantsUsed = variantsUsed;
    this.variantsLimit = variantsLimit;
  }
}

// --- Resumes ---

export interface ResumeListItem {
  id: string;
  name: string;
  templateId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Resume {
  id: string;
  userId: string;
  name: string;
  templateId: string | null;
  summary: string;
  skills: Skills;
  experiences: Experience[];
  education: Education[];
  certifications: string[];
  languages: Language[];
  projects: Project[];
  skillGroups?: SkillGroup[];
  createdAt: string;
  updatedAt: string;
  pdfImportedAt?: string | null;
}
