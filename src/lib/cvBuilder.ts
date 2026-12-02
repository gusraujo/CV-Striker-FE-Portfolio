import { ResumeVariant, Candidate } from './types';
import { groupSkillsForDisplay, type SkillDisplayGroup } from './skill-grouping';

// ── Types ──────────────────────────────────────────────────────────────────────

export type TemplateId = 'ats' | 'minimal' | 'modern' | 'tech' | 'classic' | 'executive' | 'europass';

export interface ColorTheme {
  id: string;
  name: string;
  accent: string;
  accentDark: string;
  accentBg: string;
}

export interface SectionVisibility {
  summary: boolean;
  skills: boolean;
  experience: boolean;
  education: boolean;
  projects: boolean;
  certifications: boolean;
  languages: boolean;
  awards: boolean;
}

export const DEFAULT_SECTIONS: SectionVisibility = {
  summary: true,
  skills: true,
  experience: true,
  education: true,
  projects: true,
  certifications: true,
  languages: true,
  awards: true,
};

export const COLOR_THEMES: ColorTheme[] = [
  { id: 'coral',   name: 'Coral',   accent: '#ff6b47', accentDark: '#c85000', accentBg: '#fff3ef' },
  { id: 'rose',    name: 'Rosa',    accent: '#e11d48', accentDark: '#9f1239', accentBg: '#fff1f2' },
  { id: 'navy',    name: 'Azul',    accent: '#2563eb', accentDark: '#1d4ed8', accentBg: '#eff6ff' },
  { id: 'forest',  name: 'Verde',   accent: '#16a34a', accentDark: '#15803d', accentBg: '#f0fdf4' },
  { id: 'teal',    name: 'Teal',    accent: '#0d9488', accentDark: '#0f766e', accentBg: '#f0fdfa' },
  { id: 'purple',  name: 'Roxo',    accent: '#9333ea', accentDark: '#7e22ce', accentBg: '#faf5ff' },
  { id: 'slate',   name: 'Cinza',   accent: '#475569', accentDark: '#334155', accentBg: '#f8fafc' },
  { id: 'gold',    name: 'Dourado', accent: '#b45309', accentDark: '#92400e', accentBg: '#fffbeb' },
];

export const TEMPLATES: { id: TemplateId; label: string; desc: string; recommended?: boolean }[] = [
  { id: 'ats',       label: 'ATS Friendly', desc: 'Máximo score ATS — recomendado', recommended: true },
  { id: 'classic',   label: 'Clássico',     desc: 'Corporativo, tradicional' },
  { id: 'executive', label: 'Executivo',    desc: 'Seções destacadas, formal' },
  { id: 'europass',  label: 'Europass',     desc: 'Duas colunas, estilo europeu' },
  { id: 'modern',    label: 'Modern',       desc: 'Visual, chips, destaque' },
  { id: 'minimal',   label: 'Minimal',      desc: 'Limpo, elegante, serif' },
  { id: 'tech',      label: 'Tech',         desc: 'Header escuro, chips' },
];

// ── Section labels (i18n) ─────────────────────────────────────────────────────

export type CvLang = 'PT_BR' | 'EN' | 'ES';

interface CvLabels {
  summary: string;       // "Resumo Profissional" / "Professional Summary"
  profile: string;       // minimal template summary label
  skills: string;
  experience: string;    // short form (minimal)
  experienceLong: string;// long form (ats/classic/modern)
  education: string;     // short form
  educationLong: string; // long form (ats/classic)
  projects: string;
  awards: string;
  certifications: string;
  languages: string;
  inPrep: string;        // preposition "em"/"in"/"en" for "degree in field"
  technologies: string;  // "Tecnologias:" prefix in ATS template
  present: string;       // "Atual" / "Present" / "Actualidad"
  personalInfo: string;  // "Informações Pessoais" / "Personal Information"
  levelLabels: Record<string, string>; // language proficiency level labels
}

export const LABELS: Record<CvLang, CvLabels> = {
  PT_BR: {
    summary:         'Resumo Profissional',
    profile:         'Perfil',
    skills:          'Competências',
    experience:      'Experiência',
    experienceLong:  'Experiência Profissional',
    education:       'Formação',
    educationLong:   'Formação Acadêmica',
    projects:        'Projetos',
    awards:          'Conquistas',
    certifications:  'Certificações',
    languages:       'Idiomas',
    inPrep:          'em',
    technologies:    'Tecnologias',
    present:         'Atual',
    personalInfo:    'Informações Pessoais',
    levelLabels:     { BASICO: 'Básico', INTERMEDIARIO: 'Intermediário', AVANCADO: 'Avançado', FLUENTE: 'Fluente', NATIVO: 'Nativo' },
  },
  EN: {
    summary:         'Professional Summary',
    profile:         'Profile',
    skills:          'Skills',
    experience:      'Experience',
    experienceLong:  'Professional Experience',
    education:       'Education',
    educationLong:   'Education',
    projects:        'Projects',
    awards:          'Achievements',
    certifications:  'Certifications',
    languages:       'Languages',
    inPrep:          'in',
    technologies:    'Technologies',
    present:         'Present',
    personalInfo:    'Personal Information',
    levelLabels:     { BASICO: 'Basic', INTERMEDIARIO: 'Intermediate', AVANCADO: 'Advanced', FLUENTE: 'Fluent', NATIVO: 'Native' },
  },
  ES: {
    summary:         'Resumen Profesional',
    profile:         'Perfil',
    skills:          'Competencias',
    experience:      'Experiencia',
    experienceLong:  'Experiencia Profesional',
    education:       'Educación',
    educationLong:   'Educación',
    projects:        'Proyectos',
    awards:          'Logros',
    certifications:  'Certificaciones',
    languages:       'Idiomas',
    inPrep:          'en',
    technologies:    'Tecnologías',
    present:         'Actualidad',
    personalInfo:    'Información Personal',
    levelLabels:     { BASICO: 'Básico', INTERMEDIARIO: 'Intermedio', AVANCADO: 'Avanzado', FLUENTE: 'Fluido', NATIVO: 'Nativo' },
  },
};

// ── Helpers ────────────────────────────────────────────────────────────────────

function esc(s: string | undefined | null): string {
  if (!s) return '';
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function safeUrl(url: string | undefined | null): string {
  const trimmed = url?.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[\w.-]+\.[a-z]{2,}(?:[/?#].*)?$/i.test(trimmed)) return `https://${trimmed}`;
  return '';
}

function contactLink(label: string, url: string | undefined | null): string {
  const normalized = safeUrl(url);
  if (normalized) {
    return `<a href="${esc(normalized)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(label)}">${esc(normalized)}</a>`;
  }

  return url?.trim() ? esc(url.trim()) : '';
}

function period(sM: string, sY: string, eM: string, eY: string, present = 'Atual'): string {
  const start = [sM, sY].filter(Boolean).join('/');
  const end = !eY || eY === 'atual' || eY === 'current' ? present : [eM, eY].filter(Boolean).join('/');
  return [start, end].filter(Boolean).join(' – ');
}

function formatLang(l: { name?: string; level?: string | null } | string, L?: CvLabels): string {
  if (typeof l === 'string') return esc(l);
  const rawLevel = l.level && l.level !== 'null' ? l.level : null;
  const lvlMap = L?.levelLabels ?? LABELS.PT_BR.levelLabels;
  const lvl = rawLevel ? (lvlMap[rawLevel] || rawLevel) : null;
  return esc(lvl ? `${l.name} (${lvl})` : l.name ?? '');
}

function displaySkillGroupName(name: string, totalGroups: number): string {
  return totalGroups === 1 && name === 'Outras' ? 'Técnicas' : name;
}

function resolveSkillGroups(
  skills: string[] | undefined,
  providedGroups?: SkillDisplayGroup[],
): SkillDisplayGroup[] {
  const groups = (providedGroups ?? [])
    .map((group) => ({
      name: group.name,
      skills: group.skills.map((skill) => skill.trim()).filter(Boolean),
    }))
    .filter((group) => group.skills.length > 0);

  return groups.length > 0 ? groups : groupSkillsForDisplay((skills ?? []).filter(Boolean));
}

function skillGroupsHtml(
  skills: string[] | undefined,
  mode: 'chips' | 'text' = 'chips',
  providedGroups?: SkillDisplayGroup[],
): string {
  const groups = resolveSkillGroups(skills, providedGroups);
  return groups.map((group) => {
    const label = displaySkillGroupName(group.name, groups.length);
    if (mode === 'text') {
      return `<div class="skill-group skill-group--inline"><p class="skill-text"><span class="skill-inline-label">${esc(label)}:</span> ${group.skills.map(esc).join(', ')}</p></div>`;
    }

    const content = `<div class="chips">${group.skills.map((s) => `<span class="chip">${esc(s)}</span>`).join('')}</div>`;

    return `<div class="skill-group"><div class="skill-group-label">${esc(label)}</div>${content}</div>`;
  }).join('');
}

function softSkillsHtml(
  skills: string[] | undefined,
  separator = ' • ',
  mode: 'chips' | 'text' = 'chips',
): string {
  const clean = (skills ?? []).filter(Boolean);
  if (!clean.length) return '';
  if (mode === 'text') {
    return `<div class="skill-group skill-group--inline"><p class="skill-text"><span class="skill-inline-label">Comportamentais:</span> ${clean.map(esc).join(separator)}</p></div>`;
  }

  return `<div class="skill-group"><div class="skill-group-label">Comportamentais <span>(${clean.length})</span></div><p class="skill-text">${clean.map(esc).join(separator)}</p></div>`;
}

// ── ATS Score ─────────────────────────────────────────────────────────────────

export function computeAtsScore(
  resume: Candidate | ResumeVariant,
  sections: SectionVisibility,
): number {
  let score = 0;

  if (sections.summary && resume.summary?.trim()) score += 10;
  const techCount = resume.skills?.technical?.length ?? 0;
  if (sections.skills && techCount >= 8) score += 15;
  else if (sections.skills && techCount >= 4) score += 10;
  else if (sections.skills && techCount > 0) score += 5;
  if (sections.skills && (resume.skills?.soft?.length ?? 0) >= 3) score += 5;
  const expCount = resume.experiences?.length ?? 0;
  if (sections.experience && expCount >= 3) score += 20;
  else if (sections.experience && expCount >= 1) score += 13;
  if (sections.education && (resume.education?.length ?? 0) > 0) score += 15;
  if (sections.certifications && (resume.certifications?.length ?? 0) > 0) score += 10;
  if (sections.languages && (resume.languages?.length ?? 0) > 0) score += 5;

  return Math.min(100, score);
}

export function atsScoreLabel(score: number): string {
  if (score >= 80) return 'Excelente';
  if (score >= 60) return 'Bom';
  if (score >= 40) return 'Regular';
  return 'Baixo';
}

export function atsScoreColor(score: number): string {
  if (score >= 80) return '#16a34a';
  if (score >= 60) return '#d97706';
  return '#ef4444';
}

// ── HTML generators ───────────────────────────────────────────────────────────

function baseHtml(title: string, css: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8"/>
<title>${esc(title)}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&family=Lora:ital,wght@0,600;1,600&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{font-family:'DM Sans',sans-serif;font-size:10.5pt;color:#2d2a26;background:#fff;line-height:1.5}
a{color:inherit;text-decoration:none}
.page{max-width:794px;margin:0 auto;padding:14mm 18mm}
ul{margin-top:4px;padding-left:16px}
ul li{font-size:9.5pt;color:#444;margin-bottom:2px}
.chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.skill-group{margin-bottom:5px;break-inside:avoid;page-break-inside:avoid}
.skill-group:last-child{margin-bottom:0}
.skill-group--inline{margin-bottom:2px}
.skill-group-label{display:inline-block;background:#f6f3ff;border:1px solid #ded7ff;border-radius:999px;padding:1px 7px;font-size:8pt;font-weight:800;color:#4b5563;text-transform:uppercase;letter-spacing:.35px;margin-bottom:4px}
.skill-group-label span{opacity:.62;font-weight:700}
.skill-text{font-size:9.3pt;color:#333;line-height:1.42}
.skill-inline-label{font-weight:800;color:#111827}
.print-notice{background:#f5f0eb;border:1px solid #e8e0d5;border-radius:10px;padding:12px 18px;margin-bottom:20px;font-size:9.5pt;color:#666;display:flex;align-items:center;gap:10px}
.print-btn{background:#6366f1;color:#fff;border:none;border-radius:8px;padding:8px 18px;font-size:10pt;font-weight:700;font-family:'DM Sans',sans-serif;cursor:pointer;white-space:nowrap}
.print-btn:hover{background:#4f46e5}
@page{size:A4;margin:0}
@media print{.print-notice{display:none!important}.page{padding:10mm 14mm;max-width:100%}.skill-group{break-inside:avoid;page-break-inside:avoid}.skill-group--inline{margin-bottom:1.5px}.skill-text{line-height:1.34}.skill-inline-label{color:#000}}
${css}
</style>
</head>
<body>
<div class="print-notice">
<span>Clique em <strong>Imprimir</strong> para visualizar o preview e depois escolha <strong>"Salvar como PDF"</strong> como destino.</span>
<button class="print-btn" onclick="window.print()">Salvar como PDF</button>
</div>
<div class="page">
${body}
</div>
<script>
(function(){
  // Remove browser print headers/footers via @page margin:0 (already in CSS).
  // Auto-scale content to fit exactly 1 A4 page before printing.
  var A4_H_MM = 297;
  function fit(){
    var pg=document.querySelector('.page');
    if(!pg)return;
    // Reset first
    document.body.style.zoom='';
    pg.style.transform='';
    // A4 height in px at current screen DPI (use mm → px via a probe element)
    var probe=document.createElement('div');
    probe.style.cssText='position:absolute;visibility:hidden;height:'+A4_H_MM+'mm';
    document.body.appendChild(probe);
    var a4px=probe.offsetHeight||1122;
    document.body.removeChild(probe);
    var contentH=pg.offsetHeight;
    if(contentH>a4px){
      var z=a4px/contentH;
      document.body.style.zoom=z;
    }
  }
  window.addEventListener('load',fit);
  window.addEventListener('beforeprint',fit);
  window.addEventListener('afterprint',function(){document.body.style.zoom='';});
})();
</script>
</body>
</html>`;
}

// ── MODERN template ────────────────────────────────────────────────────────────

function modernCss(color: ColorTheme): string {
  return `
.cv-name{font-family:'Lora',serif;font-size:26pt;font-weight:600;color:${color.accent};letter-spacing:-0.5px}
.cv-contact{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:6px;font-size:9pt;color:#666}
.cv-contact a{color:${color.accent}}
.section{margin-bottom:16px}
.section-title{font-size:9pt;font-weight:800;color:${color.accent};text-transform:uppercase;letter-spacing:1px;border-bottom:2px solid ${color.accent};padding-bottom:3px;margin-bottom:9px}
.entry-header{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.entry-header strong{font-size:10.5pt;font-weight:700;color:#1a1a1a}
.period{font-size:8.5pt;color:#888;white-space:nowrap;flex-shrink:0}
.entry-sub{font-size:9.5pt;color:#555;margin-top:1px}
.chip{background:${color.accentBg};color:${color.accentDark};border:1px solid ${color.accent}44;border-radius:20px;padding:1px 8px;font-size:8pt;font-weight:700}
.entry{margin-bottom:10px}
.entry:last-child{margin-bottom:0}
.summary-text{font-size:10pt;color:#444;line-height:1.6}
.skills-soft{font-size:9.5pt;color:#555;margin-top:4px}
`;
}

function modernBody(
  resume: Candidate | ResumeVariant,
  sections: SectionVisibility,
  skillGroups?: SkillDisplayGroup[],
  lang: CvLang = 'PT_BR',
): string {
  const L = LABELS[lang];
  const p = resume.personalInfo;
  const contact = [
    p.email && `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`,
    p.phone && esc(p.phone),
    p.location && esc(p.location),
    p.linkedin && contactLink('LinkedIn', p.linkedin),
    p.github && contactLink('GitHub', p.github),
  ].filter(Boolean).join('<span style="color:#ddd;margin:0 2px">|</span>');

  return `
<div style="border-bottom:3px solid currentcolor;border-color:inherit;padding-bottom:12px;margin-bottom:16px">
  <div class="cv-name">${esc(p.name) || 'Nome Completo'}</div>
  ${p.title ? `<div style="font-size:11pt;color:#555;font-weight:500;margin-top:3px">${esc(p.title)}</div>` : ''}
  <div class="cv-contact">${contact}</div>
</div>
${sections.summary && resume.summary ? `<div class="section"><div class="section-title">${L.summary}</div><p class="summary-text">${esc(resume.summary)}</p></div>` : ''}
${sections.skills && (resume.skills?.technical?.length || resume.skills?.soft?.length) ? `
<div class="section"><div class="section-title">${L.skills}</div>
${skillGroupsHtml(resume.skills.technical, 'chips', skillGroups)}
${softSkillsHtml(resume.skills.soft)}
</div>` : ''}
${sections.experience && resume.experiences?.length ? `
<div class="section"><div class="section-title">${L.experienceLong}</div>
${resume.experiences.map(e => `
<div class="entry">
  <div class="entry-header"><strong>${esc(e.role)}</strong><span class="period">${period(e.startMonth,e.startYear,e.endMonth,e.endYear,L.present)}</span></div>
  <div class="entry-sub">${esc(e.company)}</div>
  ${e.technologies?.length ? `<div class="chips" style="margin-top:4px">${e.technologies.map(t=>`<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}
  ${e.description?.length ? `<ul>${e.description.filter(Boolean).map(d=>`<li>${esc(d)}</li>`).join('')}</ul>` : ''}
</div>`).join('')}
</div>` : ''}
${sections.education && resume.education?.length ? `
<div class="section"><div class="section-title">${L.education}</div>
${resume.education.map(e=>`
<div class="entry">
  <div class="entry-header"><strong>${esc(e.degree)}${e.fieldOfStudy?` ${L.inPrep} ${esc(e.fieldOfStudy)}`:''}</strong><span class="period">${period(e.startMonth,e.startYear,e.endMonth,e.endYear,L.present)}</span></div>
  <div class="entry-sub">${esc(e.institution)}</div>
</div>`).join('')}
</div>` : ''}
${sections.projects && resume.projects?.filter(p=>p.name).length ? `
<div class="section"><div class="section-title">${L.projects}</div>
${resume.projects.filter(p=>p.name).map(pr=>`
<div class="entry">
  <div class="entry-header"><strong>${esc(pr.name)}</strong></div>
  ${pr.technologies?.length ? `<div class="chips" style="margin-top:4px">${pr.technologies.map(t=>`<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}
  ${pr.description?`<p style="font-size:9.5pt;color:#555;margin-top:3px">${esc(pr.description)}</p>`:''}
</div>`).join('')}
</div>` : ''}
${sections.awards && resume.awards?.filter(Boolean).length ? `<div class="section"><div class="section-title">${L.awards}</div><p style="font-size:9.5pt;color:#444">${resume.awards.filter(Boolean).join(' • ')}</p></div>` : ''}
${(sections.certifications && resume.certifications?.length) || (sections.languages && resume.languages?.length) ? `
<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 24px">
  ${sections.certifications && resume.certifications?.length ? `<div class="section"><div class="section-title">${L.certifications}</div><p style="font-size:9.5pt;color:#444">${resume.certifications.filter(Boolean).join(' • ')}</p></div>` : ''}
  ${sections.languages && resume.languages?.length ? `<div class="section"><div class="section-title">${L.languages}</div><p style="font-size:9.5pt;color:#444">${resume.languages.filter(Boolean).map(l => formatLang(l, L)).join(' • ')}</p></div>` : ''}
</div>` : ''}`;
}

// ── MINIMAL template ───────────────────────────────────────────────────────────

function minimalCss(color: ColorTheme): string {
  return `
.cv-name{font-family:'Lora',serif;font-size:24pt;font-weight:600;color:#1a1a1a}
.cv-title-line{width:40px;height:3px;background:${color.accent};margin:8px 0}
.cv-contact{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:9pt;color:#666}
.cv-contact a{color:${color.accentDark}}
.section{margin-bottom:15px}
.section-title{font-size:8pt;font-weight:800;text-transform:uppercase;letter-spacing:2px;color:${color.accent};margin-bottom:8px}
.entry{margin-bottom:9px}
.entry:last-child{margin-bottom:0}
.entry-header{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.entry-header strong{font-size:10.5pt;font-weight:700;color:#1a1a1a}
.period{font-size:8.5pt;color:#aaa;white-space:nowrap}
.entry-sub{font-size:9pt;color:#888;font-style:italic;margin-top:1px}
.chip{background:#f4f4f5;color:#3f3f46;border-radius:4px;padding:1px 6px;font-size:8pt;font-weight:600}
.summary-text{font-family:'Lora',serif;font-style:italic;font-size:10pt;color:#555;line-height:1.7}
`;
}

function minimalBody(
  resume: Candidate | ResumeVariant,
  sections: SectionVisibility,
  skillGroups?: SkillDisplayGroup[],
  lang: CvLang = 'PT_BR',
): string {
  const L = LABELS[lang];
  const p = resume.personalInfo;
  const contact = [
    p.email && esc(p.email),
    p.phone && esc(p.phone),
    p.location && esc(p.location),
    p.linkedin && contactLink('LinkedIn', p.linkedin),
    p.github && contactLink('GitHub', p.github),
  ].filter(Boolean).join(' · ');
  return `
<div style="margin-bottom:18px">
  <div class="cv-name">${esc(p.name)||'Nome Completo'}</div>
  ${p.title ? `<div style="font-family:'Lora',serif;font-style:italic;font-size:11pt;color:#666;margin-top:2px">${esc(p.title)}</div>` : ''}
  <div class="cv-title-line"></div>
  <div class="cv-contact">${contact}</div>
</div>
${sections.summary&&resume.summary?`<div class="section"><div class="section-title">${L.profile}</div><p class="summary-text">${esc(resume.summary)}</p></div>`:''}
${sections.skills&&(resume.skills?.technical?.length||resume.skills?.soft?.length)?`<div class="section"><div class="section-title">${L.skills}</div>${skillGroupsHtml(resume.skills.technical, 'chips', skillGroups)}${softSkillsHtml(resume.skills.soft, ' · ')}</div>`:''}
${sections.experience&&resume.experiences?.length?`<div class="section"><div class="section-title">${L.experience}</div>${resume.experiences.map(e=>`<div class="entry"><div class="entry-header"><strong>${esc(e.role)}</strong><span class="period">${period(e.startMonth,e.startYear,e.endMonth,e.endYear,L.present)}</span></div><div class="entry-sub">${esc(e.company)}</div>${e.description?.length?`<ul>${e.description.filter(Boolean).map(d=>`<li>${esc(d)}</li>`).join('')}</ul>`:''}</div>`).join('')}</div>`:''}
${sections.education&&resume.education?.length?`<div class="section"><div class="section-title">${L.education}</div>${resume.education.map(e=>`<div class="entry"><div class="entry-header"><strong>${esc(e.degree)}${e.fieldOfStudy?` ${L.inPrep} ${esc(e.fieldOfStudy)}`:''}</strong><span class="period">${period(e.startMonth,e.startYear,e.endMonth,e.endYear,L.present)}</span></div><div class="entry-sub">${esc(e.institution)}</div></div>`).join('')}</div>`:''}
${sections.projects&&resume.projects?.filter(p=>p.name).length?`<div class="section"><div class="section-title">${L.projects}</div>${resume.projects.filter(p=>p.name).map(pr=>`<div class="entry"><div class="entry-header"><strong>${esc(pr.name)}</strong></div>${pr.description?`<p style="font-size:9pt;color:#888;margin-top:2px">${esc(pr.description)}</p>`:''}</div>`).join('')}</div>`:''}
${sections.awards&&resume.awards?.filter(Boolean).length?`<div class="section"><div class="section-title">${L.awards}</div><p style="font-size:9pt;color:#888">${resume.awards.filter(Boolean).join(' · ')}</p></div>`:''}
${sections.certifications&&resume.certifications?.length||sections.languages&&resume.languages?.length?`<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 24px">${sections.certifications&&resume.certifications?.length?`<div class="section"><div class="section-title">${L.certifications}</div><p style="font-size:9.5pt;color:#444">${resume.certifications.filter(Boolean).join(' · ')}</p></div>`:''}${sections.languages&&resume.languages?.length?`<div class="section"><div class="section-title">${L.languages}</div><p style="font-size:9.5pt;color:#444">${resume.languages.filter(Boolean).map(l => formatLang(l, L)).join(' · ')}</p></div>`:''}</div>`:''}`;
}

// ── TECH template ──────────────────────────────────────────────────────────────

function techCss(color: ColorTheme): string {
  return `
.cv-header-bg{background:${color.accent};padding:18px 20px;margin:-14mm -18mm 20px;border-radius:0}
.cv-name{font-family:'DM Sans',sans-serif;font-size:22pt;font-weight:800;color:#fff;letter-spacing:-0.5px}
.cv-role{font-size:10pt;color:${color.accentBg};margin-top:2px;font-weight:600}
.cv-contact{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:8px;font-size:8.5pt;color:rgba(255,255,255,0.85)}
.cv-contact a{color:#fff;text-decoration:underline;text-underline-offset:2px}
.section{margin-bottom:16px}
.section-title{font-size:9pt;font-weight:800;color:${color.accentDark};text-transform:uppercase;letter-spacing:1px;padding-bottom:4px;margin-bottom:8px;border-bottom:1px solid ${color.accent}33}
.entry{margin-bottom:10px}
.entry:last-child{margin-bottom:0}
.entry-header{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.role-label{font-family:'Courier New',monospace;font-size:9.5pt;font-weight:700;color:#1a1a1a}
.period{font-size:8pt;background:${color.accentBg};color:${color.accentDark};padding:1px 6px;border-radius:4px;white-space:nowrap;font-weight:700}
.company-label{font-size:9pt;color:#666;margin-top:2px}
.chip{background:${color.accentBg};color:${color.accentDark};border-radius:4px;padding:2px 7px;font-size:8pt;font-weight:700;font-family:'Courier New',monospace}
.summary-text{font-size:10pt;color:#444;line-height:1.6}
`;
}

function techBody(
  resume: Candidate | ResumeVariant,
  sections: SectionVisibility,
  skillGroups?: SkillDisplayGroup[],
  lang: CvLang = 'PT_BR',
): string {
  const L = LABELS[lang];
  const p = resume.personalInfo;
  const contact = [
    p.email&&`<span>${esc(p.email)}</span>`,
    p.phone&&`<span>${esc(p.phone)}</span>`,
    p.location&&`<span>${esc(p.location)}</span>`,
    p.linkedin&&contactLink('LinkedIn', p.linkedin),
    p.github&&contactLink('GitHub', p.github),
  ].filter(Boolean).join('<span style="margin:0 6px;opacity:0.5">·</span>');
  return `
<div class="cv-header-bg">
  <div class="cv-name">${esc(p.name)||'Nome Completo'}</div>
  ${p.title ? `<div class="cv-role">${esc(p.title)}</div>` : ''}
  <div class="cv-contact">${contact}</div>
</div>
${sections.summary&&resume.summary?`<div class="section"><div class="section-title">// about</div><p class="summary-text">${esc(resume.summary)}</p></div>`:''}
${sections.skills&&(resume.skills?.technical?.length||resume.skills?.soft?.length)?`<div class="section"><div class="section-title">// stack</div>${skillGroupsHtml(resume.skills.technical, 'chips', skillGroups)}${softSkillsHtml(resume.skills.soft, ' · ')}</div>`:''}
${sections.experience&&resume.experiences?.length?`<div class="section"><div class="section-title">// experience</div>${resume.experiences.map(e=>`<div class="entry"><div class="entry-header"><span class="role-label">${esc(e.role)}</span><span class="period">${period(e.startMonth,e.startYear,e.endMonth,e.endYear,L.present)}</span></div><div class="company-label">${esc(e.company)}</div>${e.technologies?.length?`<div class="chips" style="margin-top:4px">${e.technologies.map(t=>`<span class="chip">${esc(t)}</span>`).join('')}</div>`:''} ${e.description?.length?`<ul>${e.description.filter(Boolean).map(d=>`<li>${esc(d)}</li>`).join('')}</ul>`:''}</div>`).join('')}</div>`:''}
${sections.education&&resume.education?.length?`<div class="section"><div class="section-title">// education</div>${resume.education.map(e=>`<div class="entry"><div class="entry-header"><span class="role-label">${esc(e.degree)}${e.fieldOfStudy?` ${L.inPrep} ${esc(e.fieldOfStudy)}`:''}</span><span class="period">${period(e.startMonth,e.startYear,e.endMonth,e.endYear,L.present)}</span></div><div class="company-label">${esc(e.institution)}</div></div>`).join('')}</div>`:''}
${sections.projects&&resume.projects?.filter(p=>p.name).length?`<div class="section"><div class="section-title">// projects</div>${resume.projects.filter(p=>p.name).map(pr=>`<div class="entry"><div class="entry-header"><span class="role-label">${esc(pr.name)}</span></div>${pr.technologies?.length?`<div class="chips" style="margin-top:4px">${pr.technologies.map(t=>`<span class="chip">${esc(t)}</span>`).join('')}</div>`:''} ${pr.description?`<p style="font-size:9.5pt;color:#555;margin-top:3px">${esc(pr.description)}</p>`:''}</div>`).join('')}</div>`:''}
${sections.awards&&resume.awards?.filter(Boolean).length?`<div class="section"><div class="section-title">// awards</div><p style="font-size:9.5pt;color:#444">${resume.awards.filter(Boolean).join(' · ')}</p></div>`:''}
${sections.certifications&&resume.certifications?.length||sections.languages&&resume.languages?.length?`<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 24px">${sections.certifications&&resume.certifications?.length?`<div class="section"><div class="section-title">// certs</div><p style="font-size:9.5pt;color:#444">${resume.certifications.filter(Boolean).join(' · ')}</p></div>`:''}${sections.languages&&resume.languages?.length?`<div class="section"><div class="section-title">// languages</div><p style="font-size:9.5pt;color:#444">${resume.languages.filter(Boolean).map(l => formatLang(l, L)).join(' · ')}</p></div>`:''}</div>`:''}`;
}

// ── ATS FRIENDLY template ──────────────────────────────────────────────────────

function atsCss(): string {
  return `
.cv-name{font-size:16pt;font-weight:700;color:#000;text-transform:uppercase;letter-spacing:1px}
.cv-title{font-size:10pt;color:#444;font-weight:500;margin-top:2px}
.cv-contact{font-size:9pt;color:#333;margin-top:4px}
.section{margin-bottom:14px}
.section-title{font-size:10pt;font-weight:700;color:#000;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid #000;padding-bottom:2px;margin-bottom:7px}
.entry{margin-bottom:8px}
.entry:last-child{margin-bottom:0}
.role-line{font-size:10.5pt;font-weight:700;color:#000}
.company-line{font-size:9.5pt;color:#333}
.summary-text{font-size:10pt;color:#222;line-height:1.6}
`;
}

function atsBody(
  resume: Candidate | ResumeVariant,
  sections: SectionVisibility,
  skillGroups?: SkillDisplayGroup[],
  lang: CvLang = 'PT_BR',
): string {
  const L = LABELS[lang];
  const p = resume.personalInfo;
  const contact = [
    p.email && esc(p.email),
    p.phone && esc(p.phone),
    p.location && esc(p.location),
    p.linkedin && contactLink('LinkedIn', p.linkedin),
    p.github && contactLink('GitHub', p.github),
  ].filter(Boolean).join(' | ');
  return `
<div style="text-align:center;margin-bottom:16px">
  <div class="cv-name">${esc(p.name)||'NOME COMPLETO'}</div>
  ${p.title ? `<div class="cv-title">${esc(p.title)}</div>` : ''}
  <div class="cv-contact">${contact}</div>
</div>
${sections.summary&&resume.summary?`<div class="section"><div class="section-title">${L.summary}</div><p class="summary-text">${esc(resume.summary)}</p></div>`:''}
${sections.skills&&(resume.skills?.technical?.length||resume.skills?.soft?.length)?`<div class="section"><div class="section-title">${L.skills}</div>${skillGroupsHtml(resume.skills.technical, 'text', skillGroups)}${softSkillsHtml(resume.skills.soft, ', ', 'text')}</div>`:''}
${sections.experience&&resume.experiences?.length?`<div class="section"><div class="section-title">${L.experienceLong}</div>${resume.experiences.map(e=>`<div class="entry"><div class="role-line">${esc(e.role)} — ${esc(e.company)}</div><div class="company-line">${period(e.startMonth,e.startYear,e.endMonth,e.endYear,L.present)}</div>${e.description?.length?`<ul>${e.description.filter(Boolean).map(d=>`<li>${esc(d)}</li>`).join('')}</ul>`:''}</div>`).join('')}</div>`:''}
${sections.education&&resume.education?.length?`<div class="section"><div class="section-title">${L.educationLong}</div>${resume.education.map(e=>`<div class="entry"><div class="role-line">${esc(e.degree)}${e.fieldOfStudy?` ${L.inPrep} ${esc(e.fieldOfStudy)}`:''}</div><div class="company-line">${esc(e.institution)} | ${period(e.startMonth,e.startYear,e.endMonth,e.endYear,L.present)}</div></div>`).join('')}</div>`:''}
${sections.projects&&resume.projects?.filter(p=>p.name).length?`<div class="section"><div class="section-title">${L.projects}</div>${resume.projects.filter(p=>p.name).map(pr=>`<div class="entry"><div class="role-line">${esc(pr.name)}</div>${pr.technologies?.length?`<div class="company-line">${L.technologies}: ${pr.technologies.filter(Boolean).map(esc).join(', ')}</div>`:''} ${pr.description?`<ul><li style="font-size:9.5pt;color:#333">${esc(pr.description)}</li></ul>`:''}</div>`).join('')}</div>`:''}
${sections.awards&&resume.awards?.filter(Boolean).length?`<div class="section"><div class="section-title">${L.awards}</div><p style="font-size:9.5pt;color:#222">${resume.awards.filter(Boolean).join(', ')}</p></div>`:''}
${sections.certifications&&resume.certifications?.length?`<div class="section"><div class="section-title">${L.certifications}</div><p style="font-size:9.5pt;color:#222">${resume.certifications.filter(Boolean).join(', ')}</p></div>`:''}
${sections.languages&&resume.languages?.length?`<div class="section"><div class="section-title">${L.languages}</div><p style="font-size:9.5pt;color:#222">${resume.languages.filter(Boolean).map(l => formatLang(l, L)).join(', ')}</p></div>`:''}`;
}

// ── Main export ────────────────────────────────────────────────────────────────

// ── CLASSIC template ───────────────────────────────────────────────────────────

function classicCss(color: ColorTheme): string {
  return `
.cv-name{font-size:20pt;font-weight:700;color:#1a1a1a;text-align:center;letter-spacing:-0.5px}
.cv-title-line{width:60px;height:2px;background:${color.accent};margin:10px auto}
.cv-contact{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 16px;font-size:9pt;color:#666;margin-bottom:4px}
.cv-contact a{color:${color.accentDark}}
.section{margin-bottom:14px}
.section-title{font-size:10pt;font-weight:700;color:${color.accent};text-transform:uppercase;letter-spacing:1px;padding-bottom:5px;margin-bottom:8px;border-bottom:2px solid ${color.accent}}
.entry{margin-bottom:10px}
.entry:last-child{margin-bottom:0}
.entry-header{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.entry-header strong{font-size:10.5pt;font-weight:700;color:#1a1a1a}
.period{font-size:8.5pt;color:#888;white-space:nowrap}
.entry-sub{font-size:9pt;color:#666;font-style:italic;margin-top:1px}
.entry-tech{font-size:8pt;color:${color.accentDark};margin-top:3px;font-weight:600}
.chip{display:inline-block;background:${color.accentBg};color:${color.accentDark};border-radius:3px;padding:1px 6px;font-size:8pt;font-weight:600;margin:2px 2px}
.summary-text{font-size:10pt;color:#444;line-height:1.7;text-align:justify}
.entry-desc{font-size:9.5pt;color:#555;margin-top:4px;padding-left:16px}
.entry-desc li{margin-bottom:2px}
.cv-subtitle{text-align:center;font-size:10.5pt;font-weight:600;color:${color.accentDark};margin-top:3px}
`;
}

function classicBody(
  resume: Candidate | ResumeVariant,
  sections: SectionVisibility,
  skillGroups?: SkillDisplayGroup[],
  lang: CvLang = 'PT_BR',
): string {
  const L = LABELS[lang];
  const p = resume.personalInfo;
  const contact = [
    p.email&&`<span>${esc(p.email)}</span>`,
    p.phone&&`<span>${esc(p.phone)}</span>`,
    p.location&&`<span>${esc(p.location)}</span>`,
    p.linkedin&&contactLink('LinkedIn', p.linkedin),
    p.github&&contactLink('GitHub', p.github),
  ].filter(Boolean).join(' <span style="color:#ccc">|</span> ');

  return `
<div class="cv-name">${esc(p.name) || 'Nome Completo'}</div>
${p.title ? `<div class="cv-subtitle">${esc(p.title)}</div>` : ''}
<div class="cv-title-line"></div>
<div class="cv-contact">${contact}</div>
${sections.summary && resume.summary ? `<div class="section"><div class="section-title">${L.summary}</div><p class="summary-text">${esc(resume.summary)}</p></div>` : ''}
${sections.skills && (resume.skills?.technical?.length || resume.skills?.soft?.length) ? `
<div class="section"><div class="section-title">${L.skills}</div>
${skillGroupsHtml(resume.skills.technical, 'chips', skillGroups)}
${softSkillsHtml(resume.skills.soft)}
</div>` : ''}
${sections.experience && resume.experiences?.length ? `
<div class="section"><div class="section-title">${L.experienceLong}</div>
${resume.experiences.map(e => `
<div class="entry">
  <div class="entry-header"><strong>${esc(e.role)}</strong><span class="period">${period(e.startMonth,e.startYear,e.endMonth,e.endYear,L.present)}</span></div>
  <div class="entry-sub">${esc(e.company)}</div>
  ${e.technologies?.length ? `<div class="entry-tech">${e.technologies.join(' · ')}</div>` : ''}
  ${e.description?.length ? `<ul class="entry-desc">${e.description.filter(Boolean).map(d=>`<li>${esc(d)}</li>`).join('')}</ul>` : ''}
</div>`).join('')}
</div>` : ''}
${sections.education && resume.education?.length ? `
<div class="section"><div class="section-title">${L.educationLong}</div>
${resume.education.map(e=>`
<div class="entry">
  <div class="entry-header"><strong>${esc(e.degree)}${e.fieldOfStudy?` — ${esc(e.fieldOfStudy)}`:''}</strong><span class="period">${period(e.startMonth,e.startYear,e.endMonth,e.endYear,L.present)}</span></div>
  <div class="entry-sub">${esc(e.institution)}</div>
</div>`).join('')}
</div>` : ''}
${sections.projects && resume.projects?.filter(p=>p.name).length ? `
<div class="section"><div class="section-title">${L.projects}</div>
${resume.projects.filter(p=>p.name).map(pr=>`
<div class="entry">
  <div class="entry-header"><strong>${esc(pr.name)}</strong></div>
  ${pr.technologies?.length ? `<div class="entry-tech">${pr.technologies.join(' · ')}</div>` : ''}
  ${pr.description?`<p style="font-size:9.5pt;color:#555;margin-top:3px">${esc(pr.description)}</p>`:''}
</div>`).join('')}
</div>` : ''}
${sections.awards && resume.awards?.filter(Boolean).length ? `<div class="section"><div class="section-title">${L.awards}</div><p style="font-size:9.5pt;color:#444">${resume.awards.filter(Boolean).join(' • ')}</p></div>` : ''}
${(sections.certifications && resume.certifications?.length) || (sections.languages && resume.languages?.length) ? `
<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 24px">
  ${sections.certifications && resume.certifications?.length ? `<div class="section"><div class="section-title">${L.certifications}</div><p style="font-size:9.5pt;color:#444">${resume.certifications.filter(Boolean).join(' • ')}</p></div>` : ''}
  ${sections.languages && resume.languages?.length ? `<div class="section"><div class="section-title">${L.languages}</div><p style="font-size:9.5pt;color:#444">${resume.languages.filter(Boolean).map(l => formatLang(l, L)).join(' • ')}</p></div>` : ''}
</div>` : ''}`;
}

// ── EXECUTIVE template ─────────────────────────────────────────────────────────

function executiveCss(color: ColorTheme): string {
  return `
.cv-name{font-size:22pt;font-weight:700;color:#1a1a1a;text-align:center;letter-spacing:-0.3px}
.cv-subtitle{text-align:center;font-size:11pt;font-weight:600;color:${color.accentDark};margin-top:4px}
.cv-contact{text-align:center;font-size:9pt;color:#555;margin-top:5px}
.cv-contact a{color:inherit;text-decoration:none}
.section{margin-bottom:12px}
.section-title{display:block;font-size:8.5pt;font-weight:800;color:${color.accentDark};text-transform:uppercase;letter-spacing:1.4px;background:${color.accentBg};border-top:2px solid ${color.accent};padding:4px 10px;margin-bottom:9px}
.entry{margin-bottom:9px}
.entry:last-child{margin-bottom:0}
.entry-header{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.entry-header strong{font-size:10.5pt;font-weight:700;color:#1a1a1a}
.period{font-size:8.5pt;color:#777;white-space:nowrap;flex-shrink:0}
.entry-sub{font-size:9pt;color:#666;font-style:italic;margin-top:1px}
.summary-text{font-size:10pt;color:#444;line-height:1.65;text-align:justify}
`;
}

function executiveBody(
  resume: Candidate | ResumeVariant,
  sections: SectionVisibility,
  skillGroups?: SkillDisplayGroup[],
  lang: CvLang = 'PT_BR',
): string {
  const L = LABELS[lang];
  const p = resume.personalInfo;
  const contact = [
    p.email && `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`,
    p.phone && esc(p.phone),
    p.location && esc(p.location),
    p.linkedin && contactLink('LinkedIn', p.linkedin),
    p.github && contactLink('GitHub', p.github),
  ].filter(Boolean).join('<span style="color:#ccc;margin:0 6px">|</span>');

  return `
<div style="text-align:center;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid #eee">
  <div class="cv-name">${esc(p.name) || 'Nome Completo'}</div>
  ${p.title ? `<div class="cv-subtitle">${esc(p.title)}</div>` : ''}
  <div class="cv-contact">${contact}</div>
</div>
${sections.summary && resume.summary ? `<div class="section"><div class="section-title">${L.summary}</div><p class="summary-text">${esc(resume.summary)}</p></div>` : ''}
${sections.experience && resume.experiences?.length ? `
<div class="section"><div class="section-title">${L.experienceLong}</div>
${resume.experiences.map(e => `
<div class="entry">
  <div class="entry-header"><strong>${esc(e.role)}</strong><span class="period">${period(e.startMonth, e.startYear, e.endMonth, e.endYear, L.present)}</span></div>
  <div class="entry-sub">${esc(e.company)}</div>
  ${e.description?.length ? `<ul>${e.description.filter(Boolean).map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
</div>`).join('')}
</div>` : ''}
${sections.education && resume.education?.length ? `
<div class="section"><div class="section-title">${L.educationLong}</div>
${resume.education.map(e => `
<div class="entry">
  <div class="entry-header"><strong>${esc(e.degree)}${e.fieldOfStudy ? ` ${L.inPrep} ${esc(e.fieldOfStudy)}` : ''}</strong><span class="period">${period(e.startMonth, e.startYear, e.endMonth, e.endYear, L.present)}</span></div>
  <div class="entry-sub">${esc(e.institution)}</div>
</div>`).join('')}
</div>` : ''}
${sections.skills && (resume.skills?.technical?.length || resume.skills?.soft?.length) ? `
<div class="section"><div class="section-title">${L.skills}</div>
${skillGroupsHtml(resume.skills.technical, 'text', skillGroups)}
${softSkillsHtml(resume.skills.soft, ', ', 'text')}
</div>` : ''}
${sections.projects && resume.projects?.filter(p => p.name).length ? `
<div class="section"><div class="section-title">${L.projects}</div>
${resume.projects.filter(p => p.name).map(pr => `
<div class="entry">
  <div class="entry-header"><strong>${esc(pr.name)}</strong></div>
  ${pr.technologies?.length ? `<p style="font-size:8.5pt;color:#777;margin-top:1px">${pr.technologies.filter(Boolean).map(esc).join(' · ')}</p>` : ''}
  ${pr.description ? `<p style="font-size:9.5pt;color:#555;margin-top:3px">${esc(pr.description)}</p>` : ''}
</div>`).join('')}
</div>` : ''}
${sections.awards && resume.awards?.filter(Boolean).length ? `<div class="section"><div class="section-title">${L.awards}</div><p style="font-size:9.5pt;color:#444">${resume.awards.filter(Boolean).join(', ')}</p></div>` : ''}
${(sections.certifications && resume.certifications?.length) || (sections.languages && resume.languages?.length) ? `
<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 24px">
  ${sections.certifications && resume.certifications?.length ? `<div class="section"><div class="section-title">${L.certifications}</div><ul>${resume.certifications.filter(Boolean).map(c => `<li style="font-size:9pt;color:#444">${esc(c)}</li>`).join('')}</ul></div>` : ''}
  ${sections.languages && resume.languages?.length ? `<div class="section"><div class="section-title">${L.languages}</div><p style="font-size:9.5pt;color:#444">${resume.languages.filter(Boolean).map(l => formatLang(l, L)).join(' · ')}</p></div>` : ''}
</div>` : ''}`;
}

// ── EUROPASS template ──────────────────────────────────────────────────────────

function europassCss(color: ColorTheme): string {
  return `
.cv-name{font-size:21pt;font-weight:700;color:#1a1a1a;text-align:center;letter-spacing:-0.3px;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid #d0d0d0}
.ep-row{display:flex;width:100%}
.ep-label{width:130px;min-width:130px;text-align:right;vertical-align:top;padding:6px 14px 10px 0;font-size:9pt;font-weight:700;color:#1a1a1a;line-height:1.35;flex-shrink:0}
.ep-content{flex:1;padding:6px 0 10px 0;font-size:9.5pt;color:#333;line-height:1.45;min-width:0}
.ep-sep{height:1px;background:#e0e0e0;margin:2px 0 4px}
.ep-entry{margin-bottom:9px}
.ep-entry:last-child{margin-bottom:0}
.ep-header{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.ep-role{font-size:10pt;font-weight:700;color:#1a1a1a}
.ep-period{font-size:8.5pt;color:#777;white-space:nowrap;flex-shrink:0}
.ep-sub{font-size:9pt;color:#555;font-style:italic;margin-top:2px}
.ep-contact a{color:#333;text-decoration:underline;text-underline-offset:2px}
.ep-skill-cat{font-size:7.5pt;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:${color.accentDark};margin-bottom:3px;margin-top:6px}
.ep-skill-cat:first-child{margin-top:0}
.ep-skill-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px 10px;font-size:9pt;color:#333;margin-bottom:2px}
.ep-lang-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 10px;font-size:9pt;color:#333}
.ep-lang-item-name{font-weight:600;color:#1a1a1a}
.ep-lang-item-level{font-size:8.5pt;color:#666}
`;
}

function europassBody(
  resume: Candidate | ResumeVariant,
  sections: SectionVisibility,
  skillGroups?: SkillDisplayGroup[],
  lang: CvLang = 'PT_BR',
): string {
  const L = LABELS[lang];
  const p = resume.personalInfo;

  const contactLines = [
    p.location && `<div class="ep-contact">&#9717; ${esc(p.location)}</div>`,
    p.phone    && `<div class="ep-contact">&#9742; ${esc(p.phone)}</div>`,
    p.email    && `<div class="ep-contact">&#9993; <a href="mailto:${esc(p.email)}">${esc(p.email)}</a></div>`,
    p.linkedin && `<div class="ep-contact">in ${contactLink('LinkedIn', p.linkedin)}</div>`,
    p.github   && `<div class="ep-contact">&#9653; ${contactLink('GitHub', p.github)}</div>`,
  ].filter(Boolean).join('');

  const resolvedGroups = resolveSkillGroups(resume.skills?.technical, skillGroups);

  const skillsContent = resolvedGroups.length ? [
    resolvedGroups.map(g => {
      const catName = displaySkillGroupName(g.name, resolvedGroups.length);
      const items = g.skills.map(s => `<span>${esc(s)}</span>`).join('');
      return `<div class="ep-skill-cat">&#9432; ${esc(catName.toUpperCase())}</div><div class="ep-skill-grid">${items}</div>`;
    }).join(''),
    resume.skills?.soft?.length ? `<div class="ep-skill-cat">&#9432; COMPORTAMENTAIS</div><div class="ep-skill-grid">${resume.skills.soft.filter(Boolean).map(s => `<span>${esc(s)}</span>`).join('')}</div>` : '',
  ].filter(Boolean).join('') : '';

  const langsContent = resume.languages?.filter(Boolean).length ? `
<div class="ep-skill-cat">&#9432; ${esc(L.languages.toUpperCase())}</div>
<div class="ep-lang-grid">
${resume.languages.filter(Boolean).map(l => {
    if (typeof l === 'string') return `<div><div class="ep-lang-item-name">${esc(l)}</div></div>`;
    const rawLevel = l.level != null ? l.level : null;
    const lvl = rawLevel ? (L.levelLabels[rawLevel] || rawLevel) : null;
    return `<div><div class="ep-lang-item-name">${esc(l.name ?? '')}</div>${lvl ? `<div class="ep-lang-item-level">${esc(lvl)}</div>` : ''}</div>`;
  }).join('')}
</div>` : '';

  const rows: string[] = [];

  rows.push(`<div class="ep-row"><div class="ep-label">${esc(L.personalInfo)}</div><div class="ep-content" style="font-size:9pt">${contactLines}</div></div>`);

  if (sections.summary && resume.summary) {
    rows.push(`<div class="ep-row"><div class="ep-label">${esc(L.profile)}</div><div class="ep-content"><p style="color:#444;line-height:1.6">${esc(resume.summary)}</p></div></div>`);
  }

  if (sections.education && resume.education?.length) {
    const edHtml = resume.education.map(e => `
<div class="ep-entry">
  <div class="ep-header"><span class="ep-role">${esc(e.degree)}${e.fieldOfStudy ? ` (${esc(e.fieldOfStudy)})` : ''}</span><span class="ep-period">${period(e.startMonth, e.startYear, e.endMonth, e.endYear, L.present)}</span></div>
  <div class="ep-sub">${esc(e.institution)}</div>
</div>`).join('');
    rows.push(`<div class="ep-row"><div class="ep-label">${esc(L.educationLong)}</div><div class="ep-content">${edHtml}</div></div>`);
  }

  if (sections.experience && resume.experiences?.length) {
    const expHtml = resume.experiences.map(e => `
<div class="ep-entry">
  <div class="ep-header"><span class="ep-role">${esc(e.role)}</span><span class="ep-period">${period(e.startMonth, e.startYear, e.endMonth, e.endYear, L.present)}</span></div>
  <div class="ep-sub">${esc(e.company)}</div>
  ${e.description?.length ? `<ul style="margin-top:4px">${e.description.filter(Boolean).map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
</div>`).join('');
    rows.push(`<div class="ep-row"><div class="ep-label">${esc(L.experienceLong)}</div><div class="ep-content">${expHtml}</div></div>`);
  }

  if (sections.projects && resume.projects?.filter(pr => pr.name).length) {
    const projHtml = resume.projects.filter(pr => pr.name).map(pr => `
<div class="ep-entry">
  <div class="ep-role">${esc(pr.name)}</div>
  ${pr.technologies?.length ? `<div style="font-size:8.5pt;color:#777;margin-top:1px">${pr.technologies.filter(Boolean).map(esc).join(' · ')}</div>` : ''}
  ${pr.description ? `<p style="font-size:9pt;color:#555;margin-top:2px">${esc(pr.description)}</p>` : ''}
</div>`).join('');
    rows.push(`<div class="ep-row"><div class="ep-label">${esc(L.projects)}</div><div class="ep-content">${projHtml}</div></div>`);
  }

  const combinedSkills = [skillsContent, (sections.languages ? langsContent : '')].filter(Boolean).join('');
  const certContent = sections.certifications && resume.certifications?.filter(Boolean).length
    ? `<div class="ep-skill-cat">&#9432; ${esc(L.certifications.toUpperCase())}</div><ul style="margin-top:2px">${resume.certifications.filter(Boolean).map(c => `<li style="font-size:9pt;color:#444">${esc(c)}</li>`).join('')}</ul>`
    : '';

  if (sections.skills && combinedSkills) {
    rows.push(`<div class="ep-row"><div class="ep-label">${esc(L.skills)}</div><div class="ep-content">${combinedSkills}${certContent}</div></div>`);
  } else if (certContent) {
    rows.push(`<div class="ep-row"><div class="ep-label">${esc(L.certifications)}</div><div class="ep-content">${certContent}</div></div>`);
  }

  if (sections.awards && resume.awards?.filter(Boolean).length) {
    rows.push(`<div class="ep-row"><div class="ep-label">${esc(L.awards)}</div><div class="ep-content"><p style="font-size:9.5pt;color:#444">${resume.awards.filter(Boolean).join(' · ')}</p></div></div>`);
  }

  return `<div style="text-align:center;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid #d0d0d0"><div class="cv-name" style="text-align:center">${esc(p.name) || 'Nome Completo'}</div>${p.title ? `<div style="font-size:11pt;color:#555;font-weight:500;margin-top:4px">${esc(p.title)}</div>` : ''}</div>\n${rows.join('<div class="ep-sep"></div>\n')}`;
}

export function generateCvHtml(
  resume: Candidate | ResumeVariant,
  template: TemplateId,
  color: ColorTheme,
  sections: SectionVisibility,
  skillGroups?: SkillDisplayGroup[],
  lang: CvLang = 'PT_BR',
): string {
  const name = resume.personalInfo?.name || 'Curriculo';
  switch (template) {
    case 'modern':  return baseHtml(name, modernCss(color),  modernBody(resume, sections, skillGroups, lang));
    case 'minimal': return baseHtml(name, minimalCss(color), minimalBody(resume, sections, skillGroups, lang));
    case 'tech':    return baseHtml(name, techCss(color),    techBody(resume, sections, skillGroups, lang));
    case 'ats':     return baseHtml(name, atsCss(),          atsBody(resume, sections, skillGroups, lang));
    case 'classic':   return baseHtml(name, classicCss(color),   classicBody(resume, sections, skillGroups, lang));
    case 'executive': return baseHtml(name, executiveCss(color), executiveBody(resume, sections, skillGroups, lang));
    case 'europass':  return baseHtml(name, europassCss(color),  europassBody(resume, sections, skillGroups, lang));
  }
}
