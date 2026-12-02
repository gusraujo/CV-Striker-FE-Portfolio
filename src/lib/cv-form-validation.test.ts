import { describe, expect, it } from 'vitest';

import { sanitizeProfileDraftForSave, sanitizeResumeDraftForSave, validateProfileDraft, validateResumeDraft } from '@/lib/cv-form-validation';
import type { Resume, UserProfile } from '@/lib/types';

const baseResume: Resume = {
  id: 'resume-1',
  userId: 'user-1',
  name: 'Currículo Produto',
  templateId: null,
  summary: 'Profissional com experiência em produto, operação e análise de processos.',
  skills: {
    technical: ['Excel', 'SQL'],
    soft: ['Comunicação'],
  },
  experiences: [
    {
      company: 'Empresa X',
      role: 'Analista',
      startMonth: '01',
      startYear: '2023',
      endMonth: '03',
      endYear: '2024',
      description: ['Organização de rotinas e melhoria de processos.'],
      technologies: ['Excel'],
    },
  ],
  education: [
    {
      institution: 'Universidade Y',
      degree: 'Bacharelado',
      fieldOfStudy: 'Administração',
      startMonth: '',
      startYear: '2020',
      endMonth: '',
      endYear: '2024',
    },
  ],
  certifications: ['Yellow Belt'],
  languages: [{ name: 'Inglês', level: 'INTERMEDIARIO' }],
  projects: [
    {
      name: 'Projeto Z',
      description: 'Automatização de relatórios e padronização de indicadores.',
      technologies: ['Sheets'],
    },
  ],
  createdAt: '',
  updatedAt: '',
};

const baseProfile: UserProfile = {
  id: 'profile-1',
  userId: 'user-1',
  name: 'Gustavo Araujo',
  email: 'gus@example.com',
  phone: '+55 11 99999-0000',
  city: 'São Paulo',
  state: 'SP',
  linkedin: 'linkedin.com/in/gusgrau',
  github: 'github.com/example-user',
  portfolio: 'meusite.com',
  createdAt: '',
  updatedAt: '',
};

describe('validateResumeDraft', () => {
  it('returns no errors for a valid resume draft', () => {
    expect(validateResumeDraft(baseResume)).toEqual({});
  });

  it('returns field-specific errors for invalid experience data', () => {
    const errors = validateResumeDraft({
      ...baseResume,
      experiences: [
        {
          ...baseResume.experiences[0],
          role: '',
          startMonth: '15',
          startYear: '2023',
          endYear: '2022',
          description: [],
        },
      ],
    });

    expect(errors['experiences.0.role']).toBeTruthy();
    expect(errors['experiences.0.startMonth']).toBeTruthy();
    expect(errors['experiences.0.endYear']).toBeTruthy();
    expect(errors['experiences.0.description']).toBeTruthy();
  });

  it('strips empty repeated blocks before save', () => {
    const sanitized = sanitizeResumeDraftForSave({
      ...baseResume,
      experiences: [...baseResume.experiences, { company: '', role: '', startMonth: '', startYear: '', endMonth: '', endYear: '', description: [], technologies: [] }],
      projects: [...baseResume.projects, { name: '', description: '', technologies: [] }],
    });

    expect(sanitized.experiences).toHaveLength(1);
    expect(sanitized.projects).toHaveLength(1);
  });
});

describe('validateProfileDraft', () => {
  it('normalizes valid urls before save', () => {
    const sanitized = sanitizeProfileDraftForSave(baseProfile);

    expect(sanitized.linkedin).toBe('https://linkedin.com/in/gusgrau');
    expect(sanitized.github).toBe('https://github.com/example-user');
    expect(sanitized.portfolio).toBe('https://meusite.com');
  });

  it('returns field-specific errors for malformed profile data', () => {
    const errors = validateProfileDraft({
      ...baseProfile,
      email: 'gus@@example',
      phone: '123',
      state: 'Sao Paulo',
      linkedin: 'https://google.com/me',
      github: 'notaurl',
      portfolio: 'ht!tp://bad',
    });

    expect(errors.email).toBeTruthy();
    expect(errors.phone).toBeTruthy();
    expect(errors.state).toBeTruthy();
    expect(errors.linkedin).toBeTruthy();
    expect(errors.github).toBeTruthy();
    expect(errors.portfolio).toBeTruthy();
  });
});
