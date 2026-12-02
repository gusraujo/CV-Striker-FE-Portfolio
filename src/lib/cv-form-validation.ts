import type { Education, Experience, Language, Project, Resume, UserProfile } from '@/lib/types';

export type FieldErrorMap = Record<string, string>;

const MIN_RESUME_NAME_LENGTH = 3;
const MAX_RESUME_NAME_LENGTH = 80;
const MIN_SUMMARY_LENGTH = 40;
const MIN_PROJECT_DESCRIPTION_LENGTH = 20;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeText(value: string | null | undefined): string {
  return (value ?? '').trim();
}

function hasListContent(values: string[] | undefined | null): boolean {
  return (values ?? []).some((value) => normalizeText(value).length > 0);
}

function uniqueTrimmed(values: string[] | undefined | null): string[] {
  const seen = new Set<string>();
  const output: string[] = [];

  for (const raw of values ?? []) {
    const value = normalizeText(raw);
    if (!value) continue;
    const key = value.toLocaleLowerCase('pt-BR');
    if (seen.has(key)) continue;
    seen.add(key);
    output.push(value);
  }

  return output;
}

function isValidMonth(value: string): boolean {
  return /^(0?[1-9]|1[0-2])$/.test(normalizeText(value));
}

function isValidYear(value: string): boolean {
  const trimmed = normalizeText(value);
  if (!/^\d{4}$/.test(trimmed)) return false;

  const year = Number(trimmed);
  const currentYear = new Date().getFullYear();

  return year >= 1950 && year <= currentYear + 10;
}

function compareDateOrder(
  startYear: string,
  endYear: string,
  startMonth?: string,
  endMonth?: string,
): boolean {
  const startYearNumber = Number(normalizeText(startYear));
  const endYearNumber = Number(normalizeText(endYear));

  if (endYearNumber < startYearNumber) return false;
  if (endYearNumber > startYearNumber) return true;

  const hasBothMonths = normalizeText(startMonth).length > 0 && normalizeText(endMonth).length > 0;
  if (!hasBothMonths) return true;

  return Number(normalizeText(endMonth)) >= Number(normalizeText(startMonth));
}

function hasExperienceContent(exp: Experience): boolean {
  return [
    exp.company,
    exp.role,
    exp.startMonth,
    exp.startYear,
    exp.endMonth,
    exp.endYear,
  ].some((value) => normalizeText(value).length > 0) || hasListContent(exp.description) || hasListContent(exp.technologies);
}

function hasEducationContent(education: Education): boolean {
  return [
    education.institution,
    education.degree,
    education.fieldOfStudy,
    education.startMonth,
    education.startYear,
    education.endMonth,
    education.endYear,
  ].some((value) => normalizeText(value).length > 0);
}

function hasProjectContent(project: Project): boolean {
  return [
    project.name,
    project.description,
  ].some((value) => normalizeText(value).length > 0) || hasListContent(project.technologies);
}

function hasLanguageContent(language: Language): boolean {
  return normalizeText(language.name).length > 0 || Boolean(language.level);
}

function buildUrlWithProtocol(value: string): string {
  const trimmed = normalizeText(value);
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[\w.-]+\.[a-z]{2,}(?:[/?#].*)?$/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(buildUrlWithProtocol(value));
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function hasAllowedDomain(value: string, allowedDomains: string[]): boolean {
  try {
    const hostname = new URL(buildUrlWithProtocol(value)).hostname.toLowerCase();
    return allowedDomains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

export function sanitizeResumeDraftForSave(resume: Resume): Resume {
  return {
    ...resume,
    name: normalizeText(resume.name),
    summary: normalizeText(resume.summary),
    skills: {
      technical: uniqueTrimmed(resume.skills.technical),
      soft: uniqueTrimmed(resume.skills.soft),
    },
    experiences: resume.experiences
      .filter(hasExperienceContent)
      .map((exp) => ({
        ...exp,
        company: normalizeText(exp.company),
        role: normalizeText(exp.role),
        startMonth: normalizeText(exp.startMonth),
        startYear: normalizeText(exp.startYear),
        endMonth: normalizeText(exp.endMonth),
        endYear: normalizeText(exp.endYear),
        description: uniqueTrimmed(exp.description),
        technologies: uniqueTrimmed(exp.technologies),
      })),
    education: resume.education
      .filter(hasEducationContent)
      .map((education) => ({
        ...education,
        institution: normalizeText(education.institution),
        degree: normalizeText(education.degree),
        fieldOfStudy: normalizeText(education.fieldOfStudy),
        startMonth: normalizeText(education.startMonth),
        startYear: normalizeText(education.startYear),
        endMonth: normalizeText(education.endMonth),
        endYear: normalizeText(education.endYear),
      })),
    certifications: uniqueTrimmed(resume.certifications),
    languages: resume.languages
      .filter(hasLanguageContent)
      .map((language) => ({
        name: normalizeText(language.name),
        level: language.level,
      })),
    projects: resume.projects
      .filter(hasProjectContent)
      .map((project) => ({
        ...project,
        name: normalizeText(project.name),
        description: normalizeText(project.description),
        technologies: uniqueTrimmed(project.technologies),
      })),
  };
}

export function validateResumeDraft(resume: Resume | null | undefined): FieldErrorMap {
  const errors: FieldErrorMap = {};
  if (!resume) return errors;

  const name = normalizeText(resume.name);
  if (!name) {
    errors.name = 'Dê um nome para identificar este currículo.';
  } else if (name.length < MIN_RESUME_NAME_LENGTH) {
    errors.name = 'Use pelo menos 3 caracteres no nome do currículo.';
  } else if (name.length > MAX_RESUME_NAME_LENGTH) {
    errors.name = 'Use no máximo 80 caracteres no nome do currículo.';
  }

  const summary = normalizeText(resume.summary);
  if (!summary) {
    errors.summary = 'Escreva um resumo profissional para contextualizar sua experiência.';
  } else if (summary.length < MIN_SUMMARY_LENGTH) {
    errors.summary = 'Deixe o resumo um pouco mais completo. Tente usar pelo menos 40 caracteres.';
  }

  if (uniqueTrimmed(resume.skills.technical).length === 0) {
    errors['skills.technical'] = 'Adicione ao menos uma competência técnica relevante.';
  }

  resume.experiences.forEach((experience, index) => {
    if (!hasExperienceContent(experience)) return;

    const basePath = `experiences.${index}`;
    const role = normalizeText(experience.role);
    const company = normalizeText(experience.company);
    const startMonth = normalizeText(experience.startMonth);
    const startYear = normalizeText(experience.startYear);
    const endMonth = normalizeText(experience.endMonth);
    const endYear = normalizeText(experience.endYear);
    const description = uniqueTrimmed(experience.description);

    if (!role) errors[`${basePath}.role`] = 'Informe o cargo desta experiência.';
    if (!company) errors[`${basePath}.company`] = 'Informe a empresa desta experiência.';

    if (!startYear) {
      errors[`${basePath}.startYear`] = 'Informe o ano de início.';
    } else if (!isValidYear(startYear)) {
      errors[`${basePath}.startYear`] = 'Use um ano válido com 4 dígitos.';
    }

    if (startMonth && !isValidMonth(startMonth)) {
      errors[`${basePath}.startMonth`] = 'Use um mês entre 01 e 12.';
    }

    if (endYear && !isValidYear(endYear)) {
      errors[`${basePath}.endYear`] = 'Use um ano de término válido com 4 dígitos.';
    }

    if (endMonth && !isValidMonth(endMonth)) {
      errors[`${basePath}.endMonth`] = 'Use um mês entre 01 e 12.';
    }

    if (startYear && isValidYear(startYear) && endYear && isValidYear(endYear)) {
      if (!compareDateOrder(startYear, endYear, startMonth, endMonth)) {
        errors[`${basePath}.endYear`] = 'A data de término não pode ser anterior ao início.';
      }
    }

    if (description.length === 0) {
      errors[`${basePath}.description`] = 'Adicione pelo menos uma atividade ou resultado desta experiência.';
    }
  });

  resume.education.forEach((education, index) => {
    if (!hasEducationContent(education)) return;

    const basePath = `education.${index}`;
    const institution = normalizeText(education.institution);
    const degree = normalizeText(education.degree);
    const fieldOfStudy = normalizeText(education.fieldOfStudy);
    const startMonth = normalizeText(education.startMonth);
    const startYear = normalizeText(education.startYear);
    const endMonth = normalizeText(education.endMonth);
    const endYear = normalizeText(education.endYear);

    if (!institution) errors[`${basePath}.institution`] = 'Informe a instituição.';
    if (!degree) errors[`${basePath}.degree`] = 'Informe o grau ou curso.';
    if (fieldOfStudy && fieldOfStudy.length < 2) {
      errors[`${basePath}.fieldOfStudy`] = 'Detalhe melhor a área de formação.';
    }

    if (!startYear) {
      errors[`${basePath}.startYear`] = 'Informe o ano de início da formação.';
    } else if (!isValidYear(startYear)) {
      errors[`${basePath}.startYear`] = 'Use um ano válido com 4 dígitos.';
    }

    if (startMonth && !isValidMonth(startMonth)) {
      errors[`${basePath}.startMonth`] = 'Use um mês entre 01 e 12.';
    }

    if (endYear && !isValidYear(endYear)) {
      errors[`${basePath}.endYear`] = 'Use um ano de término válido com 4 dígitos.';
    }

    if (endMonth && !isValidMonth(endMonth)) {
      errors[`${basePath}.endMonth`] = 'Use um mês entre 01 e 12.';
    }

    if (startYear && isValidYear(startYear) && endYear && isValidYear(endYear)) {
      if (!compareDateOrder(startYear, endYear, startMonth, endMonth)) {
        errors[`${basePath}.endYear`] = 'A data de término não pode ser anterior ao início da formação.';
      }
    }
  });

  resume.projects.forEach((project, index) => {
    if (!hasProjectContent(project)) return;

    const basePath = `projects.${index}`;
    const name = normalizeText(project.name);
    const description = normalizeText(project.description);

    if (!name) errors[`${basePath}.name`] = 'Informe o nome do projeto.';
    if (!description) {
      errors[`${basePath}.description`] = 'Descreva o objetivo ou resultado do projeto.';
    } else if (description.length < MIN_PROJECT_DESCRIPTION_LENGTH) {
      errors[`${basePath}.description`] = 'Conte um pouco mais sobre o projeto. Tente usar pelo menos 20 caracteres.';
    }
  });

  resume.languages.forEach((language, index) => {
    if (!hasLanguageContent(language)) return;
    const name = normalizeText(language.name);
    if (!name) {
      errors[`languages.${index}.name`] = 'Informe o idioma.';
    }
    if (!language.level) {
      errors[`languages.${index}.level`] = 'Escolha o nível de proficiência.';
    }
  });

  return errors;
}

export function sanitizeProfileDraftForSave(profile: UserProfile): UserProfile {
  return {
    ...profile,
    name: normalizeText(profile.name),
    email: normalizeText(profile.email) || null,
    phone: normalizeText(profile.phone),
    city: normalizeText(profile.city),
    state: normalizeText(profile.state).toUpperCase(),
    linkedin: buildUrlWithProtocol(profile.linkedin),
    github: buildUrlWithProtocol(profile.github),
    portfolio: buildUrlWithProtocol(profile.portfolio),
  };
}

export function validateProfileDraft(profile: UserProfile | null | undefined): FieldErrorMap {
  const errors: FieldErrorMap = {};
  if (!profile) return errors;

  const name = normalizeText(profile.name);
  const email = normalizeText(profile.email);
  const phone = normalizeText(profile.phone);
  const city = normalizeText(profile.city);
  const state = normalizeText(profile.state);
  const linkedin = normalizeText(profile.linkedin);
  const github = normalizeText(profile.github);
  const portfolio = normalizeText(profile.portfolio);

  if (!name) {
    errors.name = 'Informe seu nome completo.';
  } else if (name.length < MIN_RESUME_NAME_LENGTH) {
    errors.name = 'Use pelo menos 3 caracteres no nome.';
  }

  if (email && !EMAIL_REGEX.test(email)) {
    errors.email = 'Use um email válido.';
  }

  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 13) {
      errors.phone = 'Use um telefone com DDD válido.';
    }
  }

  if (city && city.length < 2) {
    errors.city = 'Informe uma cidade válida.';
  }

  if (state && !/^[A-Za-z]{2}$/.test(state)) {
    errors.state = 'Use a sigla do estado com 2 letras, como SP ou RJ.';
  }

  if (linkedin) {
    if (!isValidHttpUrl(linkedin)) {
      errors.linkedin = 'Use uma URL válida do LinkedIn.';
    } else if (!hasAllowedDomain(linkedin, ['linkedin.com'])) {
      errors.linkedin = 'O link deve apontar para linkedin.com.';
    }
  }

  if (github) {
    if (!isValidHttpUrl(github)) {
      errors.github = 'Use uma URL válida do GitHub.';
    } else if (!hasAllowedDomain(github, ['github.com'])) {
      errors.github = 'O link deve apontar para github.com.';
    }
  }

  if (portfolio && !isValidHttpUrl(portfolio)) {
    errors.portfolio = 'Use uma URL válida para o portfólio.';
  }

  return errors;
}
