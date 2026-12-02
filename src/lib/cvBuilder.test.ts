import { describe, expect, it } from 'vitest';

import { COLOR_THEMES, DEFAULT_SECTIONS, generateCvHtml, type TemplateId } from '@/lib/cvBuilder';
import type { Candidate } from '@/lib/types';

const baseResume: Candidate = {
  id: 'candidate-1',
  personalInfo: {
    name: 'Gustavo Araujo',
    email: 'gus@example.com',
    phone: '+55 11 99999-0000',
    location: 'São Paulo, SP',
    linkedin: 'linkedin.com/in/gusgrau',
    github: 'github.com/example-user',
  },
  summary: 'Resumo de teste',
  skills: {
    technical: ['TypeScript', 'React'],
    soft: ['Comunicação'],
  },
  experiences: [],
  education: [],
  certifications: [],
  awards: [],
  languages: [],
  projects: [],
};

describe('generateCvHtml', () => {
  it.each<TemplateId>(['ats', 'minimal', 'modern', 'tech', 'classic'])(
    'renders clickable LinkedIn and GitHub links in template %s',
    (template) => {
      const html = generateCvHtml(baseResume, template, COLOR_THEMES[0], DEFAULT_SECTIONS);

      expect(html).toContain('href="https://linkedin.com/in/gusgrau"');
      expect(html).toContain('href="https://github.com/example-user"');
      expect(html).toContain('>https://linkedin.com/in/gusgrau</a>');
      expect(html).toContain('>https://github.com/example-user</a>');
      expect(html).not.toContain('>LinkedIn</a>');
      expect(html).not.toContain('>GitHub</a>');
      expect(html).toContain('target="_blank"');
    },
  );
});
