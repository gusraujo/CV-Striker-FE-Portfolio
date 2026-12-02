'use client';

import React, { CSSProperties } from 'react';
import { ResumeVariant, Experience, Project } from '@/lib/types';
import { TemplateId, ColorTheme, SectionVisibility, CvLang, LABELS } from '@/lib/cvBuilder';
import { InlineField } from './InlineField';
import { InlineChipList } from './InlineChipList';
import { groupSkillsForDisplay, type SkillDisplayGroup } from '@/lib/skill-grouping';

interface CvPreviewEditableProps {
  resume: ResumeVariant;
  template: TemplateId;
  color: ColorTheme;
  sections: SectionVisibility;
  onChange: (updated: ResumeVariant) => void;
  editMode?: boolean;
  onImprove?: () => Promise<void>;
  improving?: boolean;
  improveError?: string | null;
  /** Grupos de competências editados pelo usuário (sidebar). Quando fornecido, o preview usa esses grupos em vez de re-agrupar automaticamente. */
  skillGroups?: SkillDisplayGroup[];
  /** Idioma do CV — usado para traduzir títulos de seção e labels. */
  lang?: CvLang;
}

function period(sM: string, sY: string, eM: string, eY: string, present = 'Atual'): string {
  const start = [sM, sY].filter(Boolean).join('/');
  const end = !eY || eY === 'atual' || eY === 'current' ? present : [eM, eY].filter(Boolean).join('/');
  return [start, end].filter(Boolean).join(' \u2013 ');
}

function moveExp(exps: Experience[], i: number, dir: -1 | 1): Experience[] {
  const j = i + dir;
  if (j < 0 || j >= exps.length) return exps;
  const result = [...exps];
  [result[i], result[j]] = [result[j], result[i]];
  return result;
}

const moveBtn: CSSProperties = {
  fontSize: 9, padding: '1px 4px', cursor: 'pointer',
  border: '1px solid #d1d5db', borderRadius: 3,
  background: '#f9fafb', color: '#374151', lineHeight: 1.2,
};

function formatLang(l: { name?: string; level?: string | null }, levelLabels = LABELS.PT_BR.levelLabels): string {
  const raw = l.level && l.level !== 'null' ? l.level : null;
  const lvl = raw ? (levelLabels[raw] ?? raw) : null;
  return lvl ? `${l.name} (${lvl})` : (l.name ?? '');
}

function displayContactUrl(url: string | undefined | null): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[\w.-]+\.[a-z]{2,}(?:[/?#].*)?$/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function displayGroupName(group: SkillDisplayGroup, totalGroups: number): string {
  return totalGroups === 1 && group.name === 'Outras' ? 'Técnicas' : group.name;
}

function CategorizedSkills({
  technical,
  soft,
  skillGroups,
}: {
  technical: string[];
  soft: string[];
  onTechnicalSave: (items: string[]) => void;
  onSoftSave: (items: string[]) => void;
  editMode?: boolean;
  chipStyle?: CSSProperties;
  mode?: 'chips' | 'text';
  groupLabelStyle?: CSSProperties;
  textStyle?: CSSProperties;
  softSeparator?: string;
  skillGroups?: SkillDisplayGroup[];
}) {
  const technicalGroups = skillGroups ?? groupSkillsForDisplay(technical);

  // Quando skillGroups contém Comportamentais, não renderizar o bloco soft separado
  const hasSoftGroup = skillGroups?.some(
    (g) => g.name.toLowerCase().includes('comportament') || g.name.toLowerCase().includes('soft'),
  ) ?? false;

  // Skills sempre em formato limpo — edição acontece na sidebar, não no preview
  const inlineLabelStyle: CSSProperties = {
    fontWeight: 700,
    fontSize: '9.5pt',
    color: '#222',
  };

  return (
    <div style={{ display: 'grid', gap: 3 }}>
      {technicalGroups.map((group) => {
        const skills = group.skills.filter(Boolean);
        if (skills.length === 0) return null;
        const label = displayGroupName(group, technicalGroups.length);
        return (
          <p key={group.name} style={{ fontSize: '9.5pt', color: '#333', lineHeight: 1.55 }}>
            <span style={inlineLabelStyle}>{label}:</span>{' '}
            {skills.join(', ')}
          </p>
        );
      })}

      {soft.filter(Boolean).length > 0 && !hasSoftGroup && (
        <p style={{ fontSize: '9.5pt', color: '#333', lineHeight: 1.55 }}>
          <span style={inlineLabelStyle}>Comportamentais:</span>{' '}
          {soft.filter(Boolean).join(', ')}
        </p>
      )}
    </div>
  );
}

function InlineDateEditor({
  startMonth, startYear, endMonth, endYear, onChange, editMode, style,
}: {
  startMonth: string; startYear: string;
  endMonth: string; endYear: string;
  onChange: (fields: { startMonth?: string; startYear?: string; endMonth?: string; endYear?: string }) => void;
  editMode?: boolean;
  style?: CSSProperties;
}) {
  if (!editMode) {
    return <span style={style}>{period(startMonth, startYear, endMonth, endYear)}</span>;
  }
  const inp: CSSProperties = {
    border: '1px solid #d1d5db', borderRadius: 3, padding: '1px 3px',
    fontSize: 'inherit', fontFamily: 'inherit', background: '#fafafa',
    outline: 'none', color: 'inherit',
  };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', ...style }}>
      <input style={{ ...inp, width: 28 }} placeholder="MM"   value={startMonth} maxLength={2} onChange={(e) => onChange({ startMonth: e.target.value })} />
      <input style={{ ...inp, width: 42 }} placeholder="AAAA" value={startYear}  maxLength={4} onChange={(e) => onChange({ startYear:  e.target.value })} />
      <span style={{ opacity: 0.5, userSelect: 'none' }}>–</span>
      <input style={{ ...inp, width: 28 }} placeholder="MM"   value={endMonth}   maxLength={2} onChange={(e) => onChange({ endMonth:   e.target.value })} />
      <input style={{ ...inp, width: 42 }} placeholder="AAAA" value={endYear}    maxLength={4} onChange={(e) => onChange({ endYear:    e.target.value })} />
    </span>
  );
}

// ── ATS Template ────────────────────────────────────────────────────────────────

function AtsTemplate({ resume, sections, onChange, editMode, skillGroups, lang }: Omit<CvPreviewEditableProps, 'template'>) {
  const L = LABELS[lang ?? 'PT_BR'];
  const p = resume.personalInfo;
  const contact = [p.email, p.phone, p.location, displayContactUrl(p.linkedin), displayContactUrl(p.github)].filter(Boolean).join(' | ');

  const pageStyle: CSSProperties = {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '10.5pt',
    color: '#2d2a26',
    background: '#fff',
    lineHeight: 1.5,
    padding: '14mm 18mm',
    boxSizing: 'border-box',
    minHeight: '100%',
  };

  const sectionTitleStyle: CSSProperties = {
    fontSize: '10pt',
    fontWeight: 700,
    color: '#000',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    borderBottom: '1px solid #000',
    paddingBottom: 2,
    marginBottom: 7,
  };

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <div style={{ fontSize: '16pt', fontWeight: 700, color: '#000', textTransform: 'uppercase', letterSpacing: 1 }}>
          <InlineField value={p.name || ''} onSave={(v) => onChange({ ...resume, personalInfo: { ...p, name: v } })} ariaLabel="Nome" editMode={editMode} placeholder="NOME COMPLETO" />
        </div>
        {(p.title || editMode) && (
          <div style={{ fontSize: '10pt', color: '#444', fontWeight: 500, marginTop: 2 }}>
            <InlineField value={p.title ?? ''} onSave={(v) => onChange({ ...resume, personalInfo: { ...p, title: v } })} ariaLabel="Cargo profissional" editMode={editMode} placeholder="Cargo Profissional" />
          </div>
        )}
        <div style={{ fontSize: '9pt', color: '#333', marginTop: 4 }}>{contact}</div>
      </div>

      {/* Summary */}
      {sections.summary && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.summary}</div>
          <InlineField
            value={resume.summary ?? ''}
            onSave={(v) => onChange({ ...resume, summary: v })}
            multiline
            ariaLabel="Resumo profissional"
            className="block"
            editMode={editMode}
          />
        </div>
      )}

      {/* Skills */}
      {sections.skills && (resume.skills?.technical?.length > 0 || resume.skills?.soft?.length > 0) && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.skills}</div>
          <CategorizedSkills
            technical={resume.skills.technical ?? []}
            soft={resume.skills.soft ?? []}
            onTechnicalSave={(items) => onChange({ ...resume, skills: { ...resume.skills, technical: items } })}
            onSoftSave={(items) => onChange({ ...resume, skills: { ...resume.skills, soft: items } })}
            editMode={editMode}
            mode="text"
            groupLabelStyle={{ color: '#000' }}
            textStyle={{ color: '#222' }}
            skillGroups={skillGroups}
          />
        </div>
      )}

      {/* Experience */}
      {sections.experience && resume.experiences?.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.experienceLong}</div>
          {resume.experiences.map((exp: Experience, i: number) => (
            <div key={i} style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ fontSize: '10.5pt', fontWeight: 700, color: '#000' }}>
                  <InlineField value={exp.role || ''} onSave={(v) => { const upd = resume.experiences.map((e, idx) => idx === i ? { ...e, role: v } : e); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Cargo ${i + 1}`} editMode={editMode} />
                  {' — '}
                  <InlineField value={exp.company || ''} onSave={(v) => { const upd = resume.experiences.map((e, idx) => idx === i ? { ...e, company: v } : e); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Empresa ${i + 1}`} editMode={editMode} />
                </div>
                {editMode && resume.experiences.length > 1 && (
                  <div style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
                    {i > 0 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, -1) })} style={moveBtn} title="Mover para cima">↑</button>}
                    {i < resume.experiences.length - 1 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, 1) })} style={moveBtn} title="Mover para baixo">↓</button>}
                  </div>
                )}
              </div>
              <div style={{ fontSize: '9.5pt', color: '#333' }}>
                <InlineDateEditor
                  startMonth={exp.startMonth} startYear={exp.startYear}
                  endMonth={exp.endMonth} endYear={exp.endYear}
                  onChange={(fields) => {
                    const updatedExps = resume.experiences.map((e, idx) =>
                      idx === i ? { ...e, ...fields } : e
                    );
                    onChange({ ...resume, experiences: updatedExps });
                  }}
                  editMode={editMode}
                  style={{ fontSize: '8.5pt', color: '#888', whiteSpace: 'nowrap', flexShrink: 0 }}
                />
              </div>
              {exp.description?.length > 0 && (
                <ul style={{ marginTop: 4, paddingLeft: 16 }}>
                  {exp.description.filter(Boolean).map((d: string, di: number) => (
                    <li key={di} style={{ fontSize: '9.5pt', color: '#444', marginBottom: 2 }}>
                      <InlineField
                        value={d}
                        onSave={(v) => {
                          const newDesc = exp.description.map((orig, idx) => idx === di ? v : orig);
                          const updatedExps = resume.experiences.map((e, idx) =>
                            idx === i ? { ...e, description: newDesc } : e
                          );
                          onChange({ ...resume, experiences: updatedExps });
                        }}
                        multiline
                        ariaLabel={`Bullet ${di + 1} da experiência ${i + 1}`}
                        editMode={editMode}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Education */}
      {sections.education && resume.education?.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.educationLong}</div>
          {resume.education.map((edu, i) => {
            const updateEdu = (fields: Partial<typeof edu>) => {
              const updated = resume.education.map((e, idx) => idx === i ? { ...e, ...fields } : e);
              onChange({ ...resume, education: updated });
            };
            return (
              <div key={i} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <div style={{ fontSize: '10.5pt', fontWeight: 700, color: '#000' }}>
                    {editMode ? (
                      <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                        <InlineField value={edu.degree} onSave={(v) => updateEdu({ degree: v })} ariaLabel={`Grau ${i+1}`} editMode={editMode} />
                        <span style={{ opacity: 0.5, fontSize: '0.85em' }}>{L.inPrep}</span>
                        <InlineField value={edu.fieldOfStudy} onSave={(v) => updateEdu({ fieldOfStudy: v })} ariaLabel={`Área ${i+1}`} editMode={editMode} />
                      </span>
                    ) : (
                      `${edu.degree}${edu.fieldOfStudy ? ` ${L.inPrep} ${edu.fieldOfStudy}` : ''}`
                    )}
                  </div>
                  <InlineDateEditor
                    startMonth={edu.startMonth} startYear={edu.startYear}
                    endMonth={edu.endMonth} endYear={edu.endYear}
                    onChange={(fields) => updateEdu(fields)}
                    editMode={editMode}
                    style={{ fontSize: '8.5pt', color: '#888', whiteSpace: 'nowrap', flexShrink: 0 }}
                  />
                </div>
                <div style={{ fontSize: '9.5pt', color: '#333', marginTop: 1 }}>
                  <InlineField value={edu.institution} onSave={(v) => updateEdu({ institution: v })} ariaLabel={`Instituição ${i+1}`} editMode={editMode} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Projects */}
      {sections.projects && resume.projects?.filter((pr: Project) => pr.name).length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.projects}</div>
          {resume.projects.filter((pr: Project) => pr.name).map((pr: Project, i: number) => (
            <div key={i} style={{ marginBottom: 8 }}>
              <div style={{ fontSize: '10.5pt', fontWeight: 700, color: '#000' }}>{pr.name}</div>
              {pr.technologies !== undefined && (
                <div style={{ fontSize: '8pt', color: '#555', marginTop: 3 }}>
                  <InlineChipList
                    items={pr.technologies ?? []}
                    onSave={(items) => {
                      const updatedProjects = resume.projects.map((p, idx) =>
                        idx === i ? { ...p, technologies: items } : p
                      );
                      onChange({ ...resume, projects: updatedProjects });
                    }}
                    ariaLabel={`Tecnologias do projeto ${i + 1}`}
                    editMode={editMode}
                  />
                </div>
              )}
              {pr.description !== undefined && (
                <ul style={{ paddingLeft: 16 }}>
                  <li style={{ fontSize: '9.5pt', color: '#333' }}>
                    <InlineField
                      value={pr.description}
                      onSave={(v) => {
                        const updatedProjects = resume.projects.map((p, idx) =>
                          idx === i ? { ...p, description: v } : p
                        );
                        onChange({ ...resume, projects: updatedProjects });
                      }}
                      multiline
                      ariaLabel={`Descrição do projeto ${i + 1}`}
                      editMode={editMode}
                    />
                  </li>
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Certifications */}
      {sections.certifications && resume.certifications?.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.certifications}</div>
          <p style={{ fontSize: '9.5pt', color: '#222' }}>
            <InlineChipList
              items={resume.certifications}
              onSave={(items) => onChange({ ...resume, certifications: items })}
              ariaLabel="Certificações"
              editMode={editMode}
            />
          </p>
        </div>
      )}

      {/* Languages */}
      {sections.languages && resume.languages?.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.languages}</div>
          <p style={{ fontSize: '9.5pt', color: '#222' }}>
            <InlineChipList
              items={(resume.languages ?? []).map(l => editMode ? l.name : formatLang(l, L.levelLabels))}
              onSave={(items) => onChange({ ...resume, languages: items.map(n => ({ name: n, level: null })) })}
              ariaLabel="Idiomas"
              editMode={editMode}
            />
          </p>
        </div>
      )}
    </div>
  );
}

// ── Classic Template ────────────────────────────────────────────────────────────

function ClassicTemplate({ resume, sections, color, onChange, editMode, skillGroups, lang }: Omit<CvPreviewEditableProps, 'template'>) {
  const L = LABELS[lang ?? 'PT_BR'];
  const p = resume.personalInfo;

  const pageStyle: CSSProperties = {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '10.5pt',
    color: '#2d2a26',
    background: '#fff',
    lineHeight: 1.5,
    padding: '14mm 18mm',
    boxSizing: 'border-box',
    minHeight: '100%',
  };

  const sectionTitleStyle: CSSProperties = {
    fontSize: '10pt',
    fontWeight: 700,
    color: color.accent,
    textTransform: 'uppercase',
    letterSpacing: '1px',
    paddingBottom: 5,
    marginBottom: 8,
    borderBottom: `2px solid ${color.accent}`,
  };

  const chipStyle: CSSProperties = {
    display: 'inline-block',
    background: color.accentBg,
    color: color.accentDark,
    borderRadius: 3,
    padding: '1px 6px',
    fontSize: '8pt',
    fontWeight: 600,
    margin: '2px 2px',
  };

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 4 }}>
        <div style={{ fontSize: '20pt', fontWeight: 700, color: '#1a1a1a', letterSpacing: '-0.5px' }}>
          <InlineField value={p.name || ''} onSave={(v) => onChange({ ...resume, personalInfo: { ...p, name: v } })} ariaLabel="Nome" editMode={editMode} placeholder="Nome Completo" />
        </div>
        {(p.title || editMode) && (
          <div style={{ fontSize: '10.5pt', color: color.accentDark, fontWeight: 600, marginTop: 3 }}>
            <InlineField value={p.title ?? ''} onSave={(v) => onChange({ ...resume, personalInfo: { ...p, title: v } })} ariaLabel="Cargo" editMode={editMode} placeholder="Cargo Profissional" />
          </div>
        )}
        <div style={{ width: 60, height: 2, background: color.accent, margin: '10px auto 6px' }} />
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '4px 16px', fontSize: '9pt', color: '#666' }}>
          {[p.email, p.phone, p.location, displayContactUrl(p.linkedin), displayContactUrl(p.github)]
            .filter(Boolean)
            .map((item, i) => <span key={i}>{item}</span>)}
        </div>
      </div>

      {/* Summary */}
      {sections.summary && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.summary}</div>
          <InlineField
            value={resume.summary ?? ''}
            onSave={(v) => onChange({ ...resume, summary: v })}
            multiline
            ariaLabel="Resumo profissional"
            className="block"
            editMode={editMode}
          />
        </div>
      )}

      {/* Skills */}
      {sections.skills && (resume.skills?.technical?.length > 0 || resume.skills?.soft?.length > 0) && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.skills}</div>
          <CategorizedSkills
            technical={resume.skills.technical ?? []}
            soft={resume.skills.soft ?? []}
            onTechnicalSave={(items) => onChange({ ...resume, skills: { ...resume.skills, technical: items } })}
            onSoftSave={(items) => onChange({ ...resume, skills: { ...resume.skills, soft: items } })}
            editMode={editMode}
            chipStyle={chipStyle}
            groupLabelStyle={{ color: color.accentDark }}
            textStyle={{ color: '#555' }}
            skillGroups={skillGroups}
          />
        </div>
      )}

      {/* Experience */}
      {sections.experience && resume.experiences?.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.experienceLong}</div>
          {resume.experiences.map((exp: Experience, i: number) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>
                  <InlineField value={exp.role || ''} onSave={(v) => { const upd = resume.experiences.map((e, idx) => idx === i ? { ...e, role: v } : e); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Cargo ${i + 1}`} editMode={editMode} />
                </strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                  <InlineDateEditor
                    startMonth={exp.startMonth} startYear={exp.startYear}
                    endMonth={exp.endMonth} endYear={exp.endYear}
                    onChange={(fields) => {
                      const updatedExps = resume.experiences.map((e, idx) =>
                        idx === i ? { ...e, ...fields } : e
                      );
                      onChange({ ...resume, experiences: updatedExps });
                    }}
                    editMode={editMode}
                    style={{ fontSize: '8.5pt', color: '#888', whiteSpace: 'nowrap', flexShrink: 0 }}
                  />
                  {editMode && resume.experiences.length > 1 && (
                    <div style={{ display: 'flex', gap: 2 }}>
                      {i > 0 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, -1) })} style={moveBtn} title="Mover para cima">↑</button>}
                      {i < resume.experiences.length - 1 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, 1) })} style={moveBtn} title="Mover para baixo">↓</button>}
                    </div>
                  )}
                </div>
              </div>
              <div style={{ fontSize: '9pt', color: '#666', fontStyle: 'italic', marginTop: 1 }}>
                <InlineField value={exp.company || ''} onSave={(v) => { const upd = resume.experiences.map((e, idx) => idx === i ? { ...e, company: v } : e); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Empresa ${i + 1}`} editMode={editMode} />
              </div>
              {exp.technologies?.length > 0 && (
                <div style={{ fontSize: '8pt', color: color.accentDark, marginTop: 3, fontWeight: 600 }}>
                  <InlineChipList
                    items={exp.technologies}
                    onSave={(items) => {
                      const updatedExps = resume.experiences.map((e, idx) =>
                        idx === i ? { ...e, technologies: items } : e
                      );
                      onChange({ ...resume, experiences: updatedExps });
                    }}
                    ariaLabel={`Tecnologias da experiência ${i + 1}`}
                    editMode={editMode}
                  />
                </div>
              )}
              {exp.description?.length > 0 && (
                <ul style={{ fontSize: '9.5pt', color: '#555', marginTop: 4, paddingLeft: 16 }}>
                  {exp.description.filter(Boolean).map((d: string, di: number) => (
                    <li key={di} style={{ marginBottom: 2 }}>
                      <InlineField
                        value={d}
                        onSave={(v) => {
                          const newDesc = exp.description.map((orig, idx) => idx === di ? v : orig);
                          const updatedExps = resume.experiences.map((e, idx) =>
                            idx === i ? { ...e, description: newDesc } : e
                          );
                          onChange({ ...resume, experiences: updatedExps });
                        }}
                        multiline
                        ariaLabel={`Bullet ${di + 1} da experiência ${i + 1}`}
                        editMode={editMode}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Education */}
      {sections.education && resume.education?.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.educationLong}</div>
          {resume.education.map((edu, i) => {
            const updateEdu = (fields: Partial<typeof edu>) => {
              const updated = resume.education.map((e, idx) => idx === i ? { ...e, ...fields } : e);
              onChange({ ...resume, education: updated });
            };
            return (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>
                    {editMode ? (
                      <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                        <InlineField value={edu.degree} onSave={(v) => updateEdu({ degree: v })} ariaLabel={`Grau ${i+1}`} editMode={editMode} />
                        <span style={{ opacity: 0.5, fontSize: '0.85em' }}>{L.inPrep}</span>
                        <InlineField value={edu.fieldOfStudy} onSave={(v) => updateEdu({ fieldOfStudy: v })} ariaLabel={`Área ${i+1}`} editMode={editMode} />
                      </span>
                    ) : (
                      `${edu.degree}${edu.fieldOfStudy ? ` ${L.inPrep} ${edu.fieldOfStudy}` : ''}`
                    )}
                  </strong>
                  <InlineDateEditor
                    startMonth={edu.startMonth} startYear={edu.startYear}
                    endMonth={edu.endMonth} endYear={edu.endYear}
                    onChange={(fields) => updateEdu(fields)}
                    editMode={editMode}
                    style={{ fontSize: '8.5pt', color: '#888', whiteSpace: 'nowrap', flexShrink: 0 }}
                  />
                </div>
                <div style={{ fontSize: '9pt', color: '#666', fontStyle: 'italic', marginTop: 1 }}>
                  <InlineField value={edu.institution} onSave={(v) => updateEdu({ institution: v })} ariaLabel={`Instituição ${i+1}`} editMode={editMode} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Projects */}
      {sections.projects && resume.projects?.filter((pr: Project) => pr.name).length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={sectionTitleStyle}>{L.projects}</div>
          {resume.projects.filter((pr: Project) => pr.name).map((pr: Project, i: number) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>{pr.name}</strong>
              {pr.technologies !== undefined && (
                <div style={{ fontSize: '8pt', color: color.accentDark, marginTop: 3 }}>
                  <InlineChipList
                    items={pr.technologies ?? []}
                    onSave={(items) => {
                      const updatedProjects = resume.projects.map((p, idx) =>
                        idx === i ? { ...p, technologies: items } : p
                      );
                      onChange({ ...resume, projects: updatedProjects });
                    }}
                    ariaLabel={`Tecnologias do projeto ${i + 1}`}
                    editMode={editMode}
                  />
                </div>
              )}
              {pr.description !== undefined && (
                <p style={{ fontSize: '9.5pt', color: '#555', marginTop: 3 }}>
                  <InlineField
                    value={pr.description}
                    onSave={(v) => {
                      const updatedProjects = resume.projects.map((p, idx) =>
                        idx === i ? { ...p, description: v } : p
                      );
                      onChange({ ...resume, projects: updatedProjects });
                    }}
                    multiline
                    ariaLabel={`Descrição do projeto ${i + 1}`}
                    editMode={editMode}
                  />
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Certifications + Languages */}
      {((sections.certifications && resume.certifications?.length > 0) || (sections.languages && resume.languages?.length > 0)) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
          {sections.certifications && resume.certifications?.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <div style={sectionTitleStyle}>{L.certifications}</div>
              <p style={{ fontSize: '9.5pt', color: '#444' }}>
                <InlineChipList
                  items={resume.certifications}
                  onSave={(items) => onChange({ ...resume, certifications: items })}
                  ariaLabel="Certificações"
                  editMode={editMode}
                />
              </p>
            </div>
          )}
          {sections.languages && resume.languages?.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <div style={sectionTitleStyle}>{L.languages}</div>
              <p style={{ fontSize: '9.5pt', color: '#444' }}>
                <InlineChipList
                  items={(resume.languages ?? []).map(l => editMode ? l.name : formatLang(l, L.levelLabels))}
                  onSave={(items) => onChange({ ...resume, languages: items.map(n => ({ name: n, level: null })) })}
                  ariaLabel="Idiomas"
                  editMode={editMode}
                />
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Modern Template ────────────────────────────────────────────────────────────

function ModernTemplate({ resume, sections, color, onChange, editMode, skillGroups, lang }: Omit<CvPreviewEditableProps, 'template'>) {
  const L = LABELS[lang ?? 'PT_BR'];
  const p = resume.personalInfo;

  const pageStyle: CSSProperties = {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '10.5pt',
    color: '#2d2a26',
    background: '#fff',
    lineHeight: 1.5,
    padding: '14mm 18mm',
    boxSizing: 'border-box',
    minHeight: '100%',
  };

  const sectionTitleStyle: CSSProperties = {
    fontSize: '9pt',
    fontWeight: 800,
    color: color.accent,
    textTransform: 'uppercase',
    letterSpacing: '1px',
    borderBottom: `2px solid ${color.accent}`,
    paddingBottom: 3,
    marginBottom: 9,
  };

  const chipStyle: CSSProperties = {
    background: color.accentBg,
    color: color.accentDark,
    border: `1px solid ${color.accent}44`,
    borderRadius: 20,
    padding: '1px 8px',
    fontSize: '8pt',
    fontWeight: 700,
    display: 'inline-block',
    margin: '2px 2px',
  };

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={{ borderBottom: `3px solid ${color.accent}`, paddingBottom: 12, marginBottom: 16 }}>
        <div style={{ fontFamily: "'Lora', serif", fontSize: '26pt', fontWeight: 600, color: color.accent, letterSpacing: '-0.5px' }}>
          <InlineField value={p.name || ''} onSave={(v) => onChange({ ...resume, personalInfo: { ...p, name: v } })} ariaLabel="Nome" editMode={editMode} placeholder="Nome Completo" />
        </div>
        {(p.title || editMode) && (
          <div style={{ fontSize: '11pt', color: '#555', fontWeight: 500, marginTop: 3 }}>
            <InlineField value={p.title ?? ''} onSave={(v) => onChange({ ...resume, personalInfo: { ...p, title: v } })} ariaLabel="Cargo" editMode={editMode} placeholder="Cargo Profissional" />
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginTop: 6, fontSize: '9pt', color: '#666' }}>
          {[p.email, p.phone, p.location, displayContactUrl(p.linkedin), displayContactUrl(p.github)]
            .filter(Boolean)
            .map((item, i) => <span key={i} style={{ color: i === 0 || i === 3 || i === 4 ? color.accent : '#666' }}>{item}</span>)}
        </div>
      </div>

      {/* Summary */}
      {sections.summary && (
        <div style={{ marginBottom: 16 }}>
          <div style={sectionTitleStyle}>{L.summary}</div>
          <InlineField
            value={resume.summary ?? ''}
            onSave={(v) => onChange({ ...resume, summary: v })}
            multiline
            ariaLabel="Resumo profissional"
            className="block"
            editMode={editMode}
          />
        </div>
      )}

      {/* Skills */}
      {sections.skills && (resume.skills?.technical?.length > 0 || resume.skills?.soft?.length > 0) && (
        <div style={{ marginBottom: 16 }}>
          <div style={sectionTitleStyle}>{L.skills}</div>
          <CategorizedSkills
            technical={resume.skills.technical ?? []}
            soft={resume.skills.soft ?? []}
            onTechnicalSave={(items) => onChange({ ...resume, skills: { ...resume.skills, technical: items } })}
            onSoftSave={(items) => onChange({ ...resume, skills: { ...resume.skills, soft: items } })}
            editMode={editMode}
            chipStyle={chipStyle}
            groupLabelStyle={{ color: color.accentDark }}
            textStyle={{ color: '#555' }}
            skillGroups={skillGroups}
          />
        </div>
      )}

      {/* Experience */}
      {sections.experience && resume.experiences?.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={sectionTitleStyle}>{L.experienceLong}</div>
          {resume.experiences.map((exp: Experience, i: number) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>
                  <InlineField value={exp.role || ''} onSave={(v) => { const upd = resume.experiences.map((e, idx) => idx === i ? { ...e, role: v } : e); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Cargo ${i + 1}`} editMode={editMode} />
                </strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                  <InlineDateEditor
                    startMonth={exp.startMonth} startYear={exp.startYear}
                    endMonth={exp.endMonth} endYear={exp.endYear}
                    onChange={(fields) => {
                      const updatedExps = resume.experiences.map((e, idx) =>
                        idx === i ? { ...e, ...fields } : e
                      );
                      onChange({ ...resume, experiences: updatedExps });
                    }}
                    editMode={editMode}
                    style={{ fontSize: '8.5pt', color: '#888', whiteSpace: 'nowrap', flexShrink: 0 }}
                  />
                  {editMode && resume.experiences.length > 1 && (
                    <div style={{ display: 'flex', gap: 2 }}>
                      {i > 0 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, -1) })} style={moveBtn} title="Mover para cima">↑</button>}
                      {i < resume.experiences.length - 1 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, 1) })} style={moveBtn} title="Mover para baixo">↓</button>}
                    </div>
                  )}
                </div>
              </div>
              <div style={{ fontSize: '9.5pt', color: '#555', marginTop: 1 }}>
                <InlineField value={exp.company || ''} onSave={(v) => { const upd = resume.experiences.map((e, idx) => idx === i ? { ...e, company: v } : e); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Empresa ${i + 1}`} editMode={editMode} />
              </div>
              {exp.technologies?.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                  {!editMode
                    ? exp.technologies.map((t, ti) => <span key={ti} style={chipStyle}>{t}</span>)
                    : <InlineChipList items={exp.technologies} onSave={(items) => { const updatedExps = resume.experiences.map((e, idx) => idx === i ? { ...e, technologies: items } : e); onChange({ ...resume, experiences: updatedExps }); }} ariaLabel={`Tecnologias da experiência ${i + 1}`} editMode={true} />
                  }
                </div>
              )}
              {exp.description?.length > 0 && (
                <ul style={{ marginTop: 4, paddingLeft: 16 }}>
                  {exp.description.filter(Boolean).map((d: string, di: number) => (
                    <li key={di} style={{ fontSize: '9.5pt', color: '#444', marginBottom: 2 }}>
                      <InlineField
                        value={d}
                        onSave={(v) => {
                          const newDesc = exp.description.map((orig, idx) => idx === di ? v : orig);
                          const updatedExps = resume.experiences.map((e, idx) =>
                            idx === i ? { ...e, description: newDesc } : e
                          );
                          onChange({ ...resume, experiences: updatedExps });
                        }}
                        multiline
                        ariaLabel={`Bullet ${di + 1} da experiência ${i + 1}`}
                        editMode={editMode}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Education */}
      {sections.education && resume.education?.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={sectionTitleStyle}>{L.education}</div>
          {resume.education.map((edu, i) => {
            const updateEdu = (fields: Partial<typeof edu>) => {
              const updated = resume.education.map((e, idx) => idx === i ? { ...e, ...fields } : e);
              onChange({ ...resume, education: updated });
            };
            return (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>
                    {editMode ? (
                      <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                        <InlineField value={edu.degree} onSave={(v) => updateEdu({ degree: v })} ariaLabel={`Grau ${i+1}`} editMode={editMode} />
                        <span style={{ opacity: 0.5, fontSize: '0.85em' }}>{L.inPrep}</span>
                        <InlineField value={edu.fieldOfStudy} onSave={(v) => updateEdu({ fieldOfStudy: v })} ariaLabel={`Área ${i+1}`} editMode={editMode} />
                      </span>
                    ) : (
                      `${edu.degree}${edu.fieldOfStudy ? ` ${L.inPrep} ${edu.fieldOfStudy}` : ''}`
                    )}
                  </strong>
                  <InlineDateEditor
                    startMonth={edu.startMonth} startYear={edu.startYear}
                    endMonth={edu.endMonth} endYear={edu.endYear}
                    onChange={(fields) => updateEdu(fields)}
                    editMode={editMode}
                    style={{ fontSize: '8.5pt', color: '#888', whiteSpace: 'nowrap', flexShrink: 0 }}
                  />
                </div>
                <div style={{ fontSize: '9.5pt', color: '#555', marginTop: 1 }}>
                  <InlineField value={edu.institution} onSave={(v) => updateEdu({ institution: v })} ariaLabel={`Instituição ${i+1}`} editMode={editMode} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Projects */}
      {sections.projects && resume.projects?.filter((pr: Project) => pr.name).length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={sectionTitleStyle}>{L.projects}</div>
          {resume.projects.filter((pr: Project) => pr.name).map((pr: Project, i: number) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>{pr.name}</strong>
              {pr.technologies !== undefined && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                  {!editMode
                    ? (pr.technologies ?? []).map((t, ti) => <span key={ti} style={chipStyle}>{t}</span>)
                    : <InlineChipList items={pr.technologies ?? []} onSave={(items) => { const updatedProjects = resume.projects.map((p, idx) => idx === i ? { ...p, technologies: items } : p); onChange({ ...resume, projects: updatedProjects }); }} ariaLabel={`Tecnologias do projeto ${i + 1}`} editMode={true} />
                  }
                </div>
              )}
              {pr.description !== undefined && (
                <p style={{ fontSize: '9.5pt', color: '#555', marginTop: 3 }}>
                  <InlineField
                    value={pr.description}
                    onSave={(v) => {
                      const updatedProjects = resume.projects.map((p, idx) =>
                        idx === i ? { ...p, description: v } : p
                      );
                      onChange({ ...resume, projects: updatedProjects });
                    }}
                    multiline
                    ariaLabel={`Descrição do projeto ${i + 1}`}
                    editMode={editMode}
                  />
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Certifications + Languages */}
      {((sections.certifications && resume.certifications?.length > 0) || (sections.languages && resume.languages?.length > 0)) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
          {sections.certifications && resume.certifications?.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={sectionTitleStyle}>{L.certifications}</div>
              <p style={{ fontSize: '9.5pt', color: '#444' }}>
                <InlineChipList
                  items={resume.certifications}
                  onSave={(items) => onChange({ ...resume, certifications: items })}
                  ariaLabel="Certificações"
                  editMode={editMode}
                />
              </p>
            </div>
          )}
          {sections.languages && resume.languages?.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={sectionTitleStyle}>{L.languages}</div>
              <p style={{ fontSize: '9.5pt', color: '#444' }}>
                <InlineChipList
                  items={(resume.languages ?? []).map(l => editMode ? l.name : formatLang(l, L.levelLabels))}
                  onSave={(items) => onChange({ ...resume, languages: items.map(n => ({ name: n, level: null })) })}
                  ariaLabel="Idiomas"
                  editMode={editMode}
                />
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Minimal Template ───────────────────────────────────────────────────────────

function MinimalTemplate({ resume, sections, color, onChange, editMode, skillGroups, lang }: Omit<CvPreviewEditableProps, 'template'>) {
  const L = LABELS[lang ?? 'PT_BR'];
  const p = resume.personalInfo;

  const pageStyle: CSSProperties = {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '10.5pt',
    color: '#2d2a26',
    background: '#fff',
    lineHeight: 1.5,
    padding: '14mm 18mm',
    boxSizing: 'border-box',
    minHeight: '100%',
  };

  const sectionTitleStyle: CSSProperties = {
    fontSize: '8pt',
    fontWeight: 800,
    textTransform: 'uppercase',
    letterSpacing: '2px',
    color: color.accent,
    marginBottom: 8,
  };

  const chipStyle: CSSProperties = {
    background: '#f4f4f5',
    color: '#3f3f46',
    borderRadius: 4,
    padding: '1px 6px',
    fontSize: '8pt',
    fontWeight: 600,
    display: 'inline-block',
    margin: '2px 2px',
  };

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: "'Lora', serif", fontSize: '24pt', fontWeight: 600, color: '#1a1a1a' }}>
          <InlineField value={p.name || ''} onSave={(v) => onChange({ ...resume, personalInfo: { ...p, name: v } })} ariaLabel="Nome" editMode={editMode} placeholder="Nome Completo" />
        </div>
        {(p.title || editMode) && (
          <div style={{ fontFamily: "'Lora', serif", fontSize: '11pt', color: '#666', fontStyle: 'italic', marginTop: 2 }}>
            <InlineField value={p.title ?? ''} onSave={(v) => onChange({ ...resume, personalInfo: { ...p, title: v } })} ariaLabel="Cargo" editMode={editMode} placeholder="Cargo Profissional" />
          </div>
        )}
        <div style={{ width: 40, height: 3, background: color.accent, margin: '8px 0' }} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', fontSize: '9pt', color: '#666' }}>
          {[p.email, p.phone, p.location, displayContactUrl(p.linkedin), displayContactUrl(p.github)]
            .filter(Boolean)
            .map((item, i) => <span key={i}>{item}</span>)}
        </div>
      </div>

      {/* Summary */}
      {sections.summary && (
        <div style={{ marginBottom: 15 }}>
          <div style={sectionTitleStyle}>{L.profile}</div>
          <InlineField
            value={resume.summary ?? ''}
            onSave={(v) => onChange({ ...resume, summary: v })}
            multiline
            ariaLabel="Resumo profissional"
            className="block"
            editMode={editMode}
          />
        </div>
      )}

      {/* Skills */}
      {sections.skills && (resume.skills?.technical?.length > 0 || resume.skills?.soft?.length > 0) && (
        <div style={{ marginBottom: 15 }}>
          <div style={sectionTitleStyle}>{L.skills}</div>
          <CategorizedSkills
            technical={resume.skills.technical ?? []}
            soft={resume.skills.soft ?? []}
            onTechnicalSave={(items) => onChange({ ...resume, skills: { ...resume.skills, technical: items } })}
            onSoftSave={(items) => onChange({ ...resume, skills: { ...resume.skills, soft: items } })}
            editMode={editMode}
            chipStyle={chipStyle}
            groupLabelStyle={{ color: color.accent }}
            textStyle={{ color: '#888' }}
            softSeparator=" · "
            skillGroups={skillGroups}
          />
        </div>
      )}

      {/* Experience */}
      {sections.experience && resume.experiences?.length > 0 && (
        <div style={{ marginBottom: 15 }}>
          <div style={sectionTitleStyle}>{L.experience}</div>
          {resume.experiences.map((exp: Experience, i: number) => (
            <div key={i} style={{ marginBottom: 9 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>
                  <InlineField value={exp.role || ''} onSave={(v) => { const upd = resume.experiences.map((e, idx) => idx === i ? { ...e, role: v } : e); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Cargo ${i + 1}`} editMode={editMode} />
                </strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                  <InlineDateEditor
                    startMonth={exp.startMonth} startYear={exp.startYear}
                    endMonth={exp.endMonth} endYear={exp.endYear}
                    onChange={(fields) => {
                      const updatedExps = resume.experiences.map((e, idx) =>
                        idx === i ? { ...e, ...fields } : e
                      );
                      onChange({ ...resume, experiences: updatedExps });
                    }}
                    editMode={editMode}
                    style={{ fontSize: '8.5pt', color: '#aaa', whiteSpace: 'nowrap', flexShrink: 0 }}
                  />
                  {editMode && resume.experiences.length > 1 && (
                    <div style={{ display: 'flex', gap: 2 }}>
                      {i > 0 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, -1) })} style={moveBtn} title="Mover para cima">↑</button>}
                      {i < resume.experiences.length - 1 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, 1) })} style={moveBtn} title="Mover para baixo">↓</button>}
                    </div>
                  )}
                </div>
              </div>
              <div style={{ fontSize: '9pt', color: '#888', fontStyle: 'italic', marginTop: 1 }}>
                <InlineField value={exp.company || ''} onSave={(v) => { const upd = resume.experiences.map((e, idx) => idx === i ? { ...e, company: v } : e); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Empresa ${i + 1}`} editMode={editMode} />
              </div>
              {exp.description?.length > 0 && (
                <ul style={{ marginTop: 4, paddingLeft: 16 }}>
                  {exp.description.filter(Boolean).map((d: string, di: number) => (
                    <li key={di} style={{ fontSize: '9.5pt', color: '#444', marginBottom: 2 }}>
                      <InlineField
                        value={d}
                        onSave={(v) => {
                          const newDesc = exp.description.map((orig, idx) => idx === di ? v : orig);
                          const updatedExps = resume.experiences.map((e, idx) =>
                            idx === i ? { ...e, description: newDesc } : e
                          );
                          onChange({ ...resume, experiences: updatedExps });
                        }}
                        multiline
                        ariaLabel={`Bullet ${di + 1} da experiência ${i + 1}`}
                        editMode={editMode}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Education */}
      {sections.education && resume.education?.length > 0 && (
        <div style={{ marginBottom: 15 }}>
          <div style={sectionTitleStyle}>{L.education}</div>
          {resume.education.map((edu, i) => {
            const updateEdu = (fields: Partial<typeof edu>) => {
              const updated = resume.education.map((e, idx) => idx === i ? { ...e, ...fields } : e);
              onChange({ ...resume, education: updated });
            };
            return (
              <div key={i} style={{ marginBottom: 9 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>
                    {editMode ? (
                      <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                        <InlineField value={edu.degree} onSave={(v) => updateEdu({ degree: v })} ariaLabel={`Grau ${i+1}`} editMode={editMode} />
                        <span style={{ opacity: 0.5, fontSize: '0.85em' }}>{L.inPrep}</span>
                        <InlineField value={edu.fieldOfStudy} onSave={(v) => updateEdu({ fieldOfStudy: v })} ariaLabel={`Área ${i+1}`} editMode={editMode} />
                      </span>
                    ) : (
                      `${edu.degree}${edu.fieldOfStudy ? ` ${L.inPrep} ${edu.fieldOfStudy}` : ''}`
                    )}
                  </strong>
                  <InlineDateEditor
                    startMonth={edu.startMonth} startYear={edu.startYear}
                    endMonth={edu.endMonth} endYear={edu.endYear}
                    onChange={(fields) => updateEdu(fields)}
                    editMode={editMode}
                    style={{ fontSize: '8.5pt', color: '#aaa', whiteSpace: 'nowrap', flexShrink: 0 }}
                  />
                </div>
                <div style={{ fontSize: '9pt', color: '#888', fontStyle: 'italic', marginTop: 1 }}>
                  <InlineField value={edu.institution} onSave={(v) => updateEdu({ institution: v })} ariaLabel={`Instituição ${i+1}`} editMode={editMode} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Projects */}
      {sections.projects && resume.projects?.filter((pr: Project) => pr.name).length > 0 && (
        <div style={{ marginBottom: 15 }}>
          <div style={sectionTitleStyle}>{L.projects}</div>
          {resume.projects.filter((pr: Project) => pr.name).map((pr: Project, i: number) => (
            <div key={i} style={{ marginBottom: 9 }}>
              <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>{pr.name}</strong>
              {pr.technologies !== undefined && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                  {!editMode
                    ? (pr.technologies ?? []).map((t, ti) => <span key={ti} style={chipStyle}>{t}</span>)
                    : <InlineChipList items={pr.technologies ?? []} onSave={(items) => { const updatedProjects = resume.projects.map((p, idx) => idx === i ? { ...p, technologies: items } : p); onChange({ ...resume, projects: updatedProjects }); }} ariaLabel={`Tecnologias do projeto ${i + 1}`} editMode={true} />
                  }
                </div>
              )}
              {pr.description !== undefined && (
                <p style={{ fontSize: '9.5pt', color: '#555', marginTop: 3 }}>
                  <InlineField
                    value={pr.description}
                    onSave={(v) => {
                      const updatedProjects = resume.projects.map((p, idx) =>
                        idx === i ? { ...p, description: v } : p
                      );
                      onChange({ ...resume, projects: updatedProjects });
                    }}
                    multiline
                    ariaLabel={`Descrição do projeto ${i + 1}`}
                    editMode={editMode}
                  />
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Certifications + Languages */}
      {((sections.certifications && resume.certifications?.length > 0) || (sections.languages && resume.languages?.length > 0)) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
          {sections.certifications && resume.certifications?.length > 0 && (
            <div style={{ marginBottom: 15 }}>
              <div style={sectionTitleStyle}>{L.certifications}</div>
              <p style={{ fontSize: '9.5pt', color: '#444' }}>
                <InlineChipList
                  items={resume.certifications}
                  onSave={(items) => onChange({ ...resume, certifications: items })}
                  ariaLabel="Certificações"
                  editMode={editMode}
                />
              </p>
            </div>
          )}
          {sections.languages && resume.languages?.length > 0 && (
            <div style={{ marginBottom: 15 }}>
              <div style={sectionTitleStyle}>{L.languages}</div>
              <p style={{ fontSize: '9.5pt', color: '#444' }}>
                <InlineChipList
                  items={(resume.languages ?? []).map(l => editMode ? l.name : formatLang(l, L.levelLabels))}
                  onSave={(items) => onChange({ ...resume, languages: items.map(n => ({ name: n, level: null })) })}
                  ariaLabel="Idiomas"
                  editMode={editMode}
                />
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Tech Template ──────────────────────────────────────────────────────────────

function TechTemplate({ resume, sections, color, onChange, editMode, skillGroups }: Omit<CvPreviewEditableProps, 'template'>) {
  const p = resume.personalInfo;

  const pageStyle: CSSProperties = {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '10.5pt',
    color: '#2d2a26',
    background: '#fff',
    lineHeight: 1.5,
    boxSizing: 'border-box',
    minHeight: '100%',
  };

  const headerBgStyle: CSSProperties = {
    background: color.accent,
    padding: '18px 20px',
    marginBottom: 20,
  };

  const contentStyle: CSSProperties = {
    padding: '0 18mm 14mm',
  };

  const sectionTitleStyle: CSSProperties = {
    fontSize: '9pt',
    fontWeight: 800,
    color: color.accentDark,
    textTransform: 'uppercase',
    letterSpacing: '1px',
    paddingBottom: 4,
    marginBottom: 8,
    borderBottom: `1px solid ${color.accent}33`,
  };

  const chipStyle: CSSProperties = {
    background: color.accentBg,
    color: color.accentDark,
    borderRadius: 4,
    padding: '2px 7px',
    fontSize: '8pt',
    fontWeight: 700,
    fontFamily: "'Courier New', monospace",
    display: 'inline-block',
    margin: '2px 2px',
  };

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={headerBgStyle}>
        <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '22pt', fontWeight: 800, color: '#fff', letterSpacing: '-0.5px' }}>
          <InlineField value={p.name || ''} onSave={(v) => onChange({ ...resume, personalInfo: { ...p, name: v } })} ariaLabel="Nome" editMode={editMode} placeholder="Nome Completo" />
        </div>
        {(p.title || editMode) && (
          <div style={{ fontSize: '10.5pt', color: 'rgba(255,255,255,0.85)', fontWeight: 600, marginTop: 3 }}>
            <InlineField value={p.title ?? ''} onSave={(v) => onChange({ ...resume, personalInfo: { ...p, title: v } })} ariaLabel="Cargo" editMode={editMode} placeholder="Cargo Profissional" />
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', marginTop: 8, fontSize: '8.5pt', color: 'rgba(255,255,255,0.85)' }}>
          {[p.email, p.phone, p.location, displayContactUrl(p.linkedin), displayContactUrl(p.github)]
            .filter(Boolean)
            .map((item, i) => <span key={i}>{item}</span>)}
        </div>
      </div>

      <div style={contentStyle}>
        {/* Summary */}
        {sections.summary && (
          <div style={{ marginBottom: 16 }}>
            <div style={sectionTitleStyle}>{'// about'}</div>
            <InlineField
              value={resume.summary ?? ''}
              onSave={(v) => onChange({ ...resume, summary: v })}
              multiline
              ariaLabel="Resumo profissional"
              className="block"
              editMode={editMode}
            />
          </div>
        )}

        {/* Skills */}
        {sections.skills && (resume.skills?.technical?.length > 0 || resume.skills?.soft?.length > 0) && (
          <div style={{ marginBottom: 16 }}>
            <div style={sectionTitleStyle}>{'// stack'}</div>
            <CategorizedSkills
              technical={resume.skills.technical ?? []}
              soft={resume.skills.soft ?? []}
              onTechnicalSave={(items) => onChange({ ...resume, skills: { ...resume.skills, technical: items } })}
              onSoftSave={(items) => onChange({ ...resume, skills: { ...resume.skills, soft: items } })}
              editMode={editMode}
              chipStyle={chipStyle}
              groupLabelStyle={{ color: color.accentDark, fontFamily: "'Courier New', monospace" }}
              textStyle={{ color: '#888' }}
              softSeparator=" · "
              skillGroups={skillGroups}
            />
          </div>
        )}

        {/* Experience */}
        {sections.experience && resume.experiences?.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={sectionTitleStyle}>{'// experience'}</div>
            {resume.experiences.map((exp: Experience, i: number) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <span style={{ fontFamily: "'Courier New', monospace", fontSize: '9.5pt', fontWeight: 700, color: '#1a1a1a' }}>
                    <InlineField value={exp.role || ''} onSave={(v) => { const upd = resume.experiences.map((e, idx) => idx === i ? { ...e, role: v } : e); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Cargo ${i + 1}`} editMode={editMode} />
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    {editMode ? (
                      <InlineDateEditor
                        startMonth={exp.startMonth} startYear={exp.startYear}
                        endMonth={exp.endMonth} endYear={exp.endYear}
                        onChange={(fields) => {
                          const updatedExps = resume.experiences.map((e, idx) =>
                            idx === i ? { ...e, ...fields } : e
                          );
                          onChange({ ...resume, experiences: updatedExps });
                        }}
                        editMode={editMode}
                        style={{ fontSize: '8.5pt', color: '#888', whiteSpace: 'nowrap', flexShrink: 0 }}
                      />
                    ) : (
                      <span style={{
                        fontSize: '8pt',
                        background: color.accentBg,
                        color: color.accentDark,
                        padding: '1px 6px',
                        borderRadius: 4,
                        whiteSpace: 'nowrap',
                        fontWeight: 700,
                      }}>
                        {period(exp.startMonth, exp.startYear, exp.endMonth, exp.endYear)}
                      </span>
                    )}
                    {editMode && resume.experiences.length > 1 && (
                      <div style={{ display: 'flex', gap: 2 }}>
                        {i > 0 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, -1) })} style={moveBtn} title="Mover para cima">↑</button>}
                        {i < resume.experiences.length - 1 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, 1) })} style={moveBtn} title="Mover para baixo">↓</button>}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ fontSize: '9pt', color: '#666', marginTop: 2 }}>
                  <InlineField value={exp.company || ''} onSave={(v) => { const upd = resume.experiences.map((e, idx) => idx === i ? { ...e, company: v } : e); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Empresa ${i + 1}`} editMode={editMode} />
                </div>
                {exp.technologies?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                    {!editMode
                      ? exp.technologies.map((t, ti) => <span key={ti} style={chipStyle}>{t}</span>)
                      : <InlineChipList items={exp.technologies} onSave={(items) => { const updatedExps = resume.experiences.map((e, idx) => idx === i ? { ...e, technologies: items } : e); onChange({ ...resume, experiences: updatedExps }); }} ariaLabel={`Tecnologias da experiência ${i + 1}`} editMode={true} />
                    }
                  </div>
                )}
                {exp.description?.length > 0 && (
                  <ul style={{ marginTop: 4, paddingLeft: 16 }}>
                    {exp.description.filter(Boolean).map((d: string, di: number) => (
                      <li key={di} style={{ fontSize: '9.5pt', color: '#444', marginBottom: 2 }}>
                        <InlineField
                          value={d}
                          onSave={(v) => {
                            const newDesc = exp.description.map((orig, idx) => idx === di ? v : orig);
                            const updatedExps = resume.experiences.map((e, idx) =>
                              idx === i ? { ...e, description: newDesc } : e
                            );
                            onChange({ ...resume, experiences: updatedExps });
                          }}
                          multiline
                          ariaLabel={`Bullet ${di + 1} da experiência ${i + 1}`}
                          editMode={editMode}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Education */}
        {sections.education && resume.education?.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={sectionTitleStyle}>{'// education'}</div>
            {resume.education.map((edu, i) => {
              const updateEdu = (fields: Partial<typeof edu>) => {
                const updated = resume.education.map((e, idx) => idx === i ? { ...e, ...fields } : e);
                onChange({ ...resume, education: updated });
              };
              return (
                <div key={i} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                    <span style={{ fontFamily: "'Courier New', monospace", fontSize: '9.5pt', fontWeight: 700, color: '#1a1a1a' }}>
                      {editMode ? (
                        <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                          <InlineField value={edu.degree} onSave={(v) => updateEdu({ degree: v })} ariaLabel={`Grau ${i+1}`} editMode={editMode} />
                          <span style={{ opacity: 0.5, fontSize: '0.85em' }}>em</span>
                          <InlineField value={edu.fieldOfStudy} onSave={(v) => updateEdu({ fieldOfStudy: v })} ariaLabel={`Área ${i+1}`} editMode={editMode} />
                        </span>
                      ) : (
                        `${edu.degree}${edu.fieldOfStudy ? ` em ${edu.fieldOfStudy}` : ''}`
                      )}
                    </span>
                    {editMode ? (
                      <InlineDateEditor
                        startMonth={edu.startMonth} startYear={edu.startYear}
                        endMonth={edu.endMonth} endYear={edu.endYear}
                        onChange={(fields) => updateEdu(fields)}
                        editMode={editMode}
                        style={{ fontSize: '8.5pt', color: '#888', whiteSpace: 'nowrap', flexShrink: 0 }}
                      />
                    ) : (
                      <span style={{
                        fontSize: '8pt',
                        background: color.accentBg,
                        color: color.accentDark,
                        padding: '1px 6px',
                        borderRadius: 4,
                        whiteSpace: 'nowrap',
                        fontWeight: 700,
                      }}>
                        {period(edu.startMonth, edu.startYear, edu.endMonth, edu.endYear)}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '9pt', color: '#666', marginTop: 2 }}>
                    <InlineField value={edu.institution} onSave={(v) => updateEdu({ institution: v })} ariaLabel={`Instituição ${i+1}`} editMode={editMode} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Projects */}
        {sections.projects && resume.projects?.filter((pr: Project) => pr.name).length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={sectionTitleStyle}>{'// projects'}</div>
            {resume.projects.filter((pr: Project) => pr.name).map((pr: Project, i: number) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <span style={{ fontFamily: "'Courier New', monospace", fontSize: '9.5pt', fontWeight: 700, color: '#1a1a1a' }}>
                  {pr.name}
                </span>
                {pr.technologies !== undefined && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                    {!editMode
                      ? (pr.technologies ?? []).map((t, ti) => <span key={ti} style={chipStyle}>{t}</span>)
                      : <InlineChipList items={pr.technologies ?? []} onSave={(items) => { const updatedProjects = resume.projects.map((p, idx) => idx === i ? { ...p, technologies: items } : p); onChange({ ...resume, projects: updatedProjects }); }} ariaLabel={`Tecnologias do projeto ${i + 1}`} editMode={true} />
                    }
                  </div>
                )}
                {pr.description !== undefined && (
                  <p style={{ fontSize: '9.5pt', color: '#555', marginTop: 3 }}>
                    <InlineField
                      value={pr.description}
                      onSave={(v) => {
                        const updatedProjects = resume.projects.map((p, idx) =>
                          idx === i ? { ...p, description: v } : p
                        );
                        onChange({ ...resume, projects: updatedProjects });
                      }}
                      multiline
                      ariaLabel={`Descrição do projeto ${i + 1}`}
                      editMode={editMode}
                    />
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Certifications + Languages */}
        {((sections.certifications && resume.certifications?.length > 0) || (sections.languages && resume.languages?.length > 0)) && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
            {sections.certifications && resume.certifications?.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={sectionTitleStyle}>{'// certs'}</div>
                <p style={{ fontSize: '9.5pt', color: '#444' }}>
                  <InlineChipList
                    items={resume.certifications}
                    onSave={(items) => onChange({ ...resume, certifications: items })}
                    ariaLabel="Certificações"
                    editMode={editMode}
                  />
                </p>
              </div>
            )}
            {sections.languages && resume.languages?.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={sectionTitleStyle}>{'// languages'}</div>
                <p style={{ fontSize: '9.5pt', color: '#444' }}>
                  <InlineChipList
                    items={(resume.languages ?? []).map(l => editMode ? l.name : formatLang(l))}
                    onSave={(items) => onChange({ ...resume, languages: items.map(n => ({ name: n, level: null })) })}
                    ariaLabel="Idiomas"
                    editMode={editMode}
                  />
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── EXECUTIVE template ──────────────────────────────────────────────────────────

function ExecutiveTemplate({ resume, color, sections, onChange, editMode, skillGroups, lang }: Omit<CvPreviewEditableProps, 'template'>) {
  const L = LABELS[lang ?? 'PT_BR'];
  const p = resume.personalInfo;

  const resolvedGroups: SkillDisplayGroup[] = skillGroups?.length
    ? skillGroups.filter(g => g.skills.length > 0)
    : groupSkillsForDisplay([...(resume.skills?.technical ?? [])].filter(Boolean));

  const pageStyle: CSSProperties = {
    fontFamily: "'DM Sans', sans-serif", fontSize: '10.5pt',
    color: '#2d2a26', background: '#fff', lineHeight: 1.5,
    padding: '14mm 18mm', boxSizing: 'border-box', minHeight: '100%',
  };
  const sectionTitle: CSSProperties = {
    display: 'block', fontSize: '8.5pt', fontWeight: 800,
    color: color.accentDark, textTransform: 'uppercase', letterSpacing: '1.4px',
    background: color.accentBg, borderTop: `2px solid ${color.accent}`,
    padding: '4px 10px', marginBottom: 9,
  };
  const entryStyle: CSSProperties = { marginBottom: 9 };
  const entryHeader: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 };
  const periodStyle: CSSProperties = { fontSize: '8.5pt', color: '#777', whiteSpace: 'nowrap', flexShrink: 0 };
  const entrySub: CSSProperties = { fontSize: '9pt', color: '#666', fontStyle: 'italic', marginTop: 1 };

  const contact = [p.email, p.phone, p.location, displayContactUrl(p.linkedin), displayContactUrl(p.github)].filter(Boolean).join(' | ');

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid #eee' }}>
        <div style={{ fontSize: '22pt', fontWeight: 700, color: '#1a1a1a', letterSpacing: '-0.3px' }}>
          <InlineField value={p.name || ''} onSave={(v: string) => onChange({ ...resume, personalInfo: { ...p, name: v } })} ariaLabel="Nome" editMode={editMode} placeholder="Nome Completo" />
        </div>
        {(p.title || editMode) && (
          <div style={{ fontSize: '11pt', color: color.accentDark, fontWeight: 600, marginTop: 4 }}>
            <InlineField value={p.title ?? ''} onSave={(v: string) => onChange({ ...resume, personalInfo: { ...p, title: v } })} ariaLabel="Cargo" editMode={editMode} placeholder="Cargo Profissional" />
          </div>
        )}
        <div style={{ fontSize: '9pt', color: '#555', marginTop: 5 }}>{contact}</div>
      </div>

      {/* Summary */}
      {sections.summary && (
        <div style={{ marginBottom: 12 }}>
          <div style={sectionTitle}>{L.summary}</div>
          <div style={{ fontSize: '10pt', color: '#444', lineHeight: 1.65 }}>
            <InlineField value={resume.summary ?? ''} onSave={(v: string) => onChange({ ...resume, summary: v })} multiline ariaLabel="Resumo" className="block" editMode={editMode} />
          </div>
        </div>
      )}

      {/* Experience */}
      {sections.experience && resume.experiences?.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={sectionTitle}>{L.experienceLong}</div>
          {resume.experiences.map((e, i) => (
            <div key={i} style={entryStyle}>
              <div style={entryHeader}>
                <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>
                  <InlineField value={e.role || ''} onSave={(v) => { const upd = resume.experiences.map((exp, idx) => idx === i ? { ...exp, role: v } : exp); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Cargo ${i + 1}`} editMode={editMode} />
                </strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                  <InlineDateEditor startMonth={e.startMonth} startYear={e.startYear} endMonth={e.endMonth} endYear={e.endYear} onChange={(fields) => { const upd = resume.experiences.map((exp, idx) => idx === i ? { ...exp, ...fields } : exp); onChange({ ...resume, experiences: upd }); }} editMode={editMode} style={periodStyle} />
                  {editMode && resume.experiences.length > 1 && (
                    <div style={{ display: 'flex', gap: 2 }}>
                      {i > 0 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, -1) })} style={moveBtn} title="Mover para cima">↑</button>}
                      {i < resume.experiences.length - 1 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, 1) })} style={moveBtn} title="Mover para baixo">↓</button>}
                    </div>
                  )}
                </div>
              </div>
              <div style={entrySub}>
                <InlineField value={e.company || ''} onSave={(v) => { const upd = resume.experiences.map((exp, idx) => idx === i ? { ...exp, company: v } : exp); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Empresa ${i + 1}`} editMode={editMode} />
              </div>
              {(e.description?.filter(Boolean).length ?? 0) > 0 && (
                <ul style={{ marginTop: 4, paddingLeft: 16 }}>
                  {e.description!.filter(Boolean).map((d, j) => (
                    <li key={j} style={{ fontSize: '9.5pt', color: '#444', marginBottom: 2 }}>
                      <InlineField value={d} onSave={(v) => { const newDesc = e.description!.map((orig, idx) => idx === j ? v : orig); const upd = resume.experiences.map((exp, idx) => idx === i ? { ...exp, description: newDesc } : exp); onChange({ ...resume, experiences: upd }); }} multiline ariaLabel={`Bullet ${j + 1} exp ${i + 1}`} editMode={editMode} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Education */}
      {sections.education && resume.education?.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={sectionTitle}>{L.educationLong}</div>
          {resume.education.map((e, i) => {
            const updateEdu = (fields: Partial<typeof e>) => {
              const updated = resume.education.map((edu, idx) => idx === i ? { ...edu, ...fields } : edu);
              onChange({ ...resume, education: updated });
            };
            return (
              <div key={i} style={entryStyle}>
                <div style={entryHeader}>
                  <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>
                    {editMode ? (
                      <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                        <InlineField value={e.degree} onSave={(v) => updateEdu({ degree: v })} ariaLabel={`Grau ${i + 1}`} editMode={editMode} />
                        <span style={{ opacity: 0.5, fontSize: '0.85em' }}>{L.inPrep}</span>
                        <InlineField value={e.fieldOfStudy} onSave={(v) => updateEdu({ fieldOfStudy: v })} ariaLabel={`Área ${i + 1}`} editMode={editMode} />
                      </span>
                    ) : (
                      `${e.degree}${e.fieldOfStudy ? ` ${L.inPrep} ${e.fieldOfStudy}` : ''}`
                    )}
                  </strong>
                  <InlineDateEditor startMonth={e.startMonth} startYear={e.startYear} endMonth={e.endMonth} endYear={e.endYear} onChange={(fields) => updateEdu(fields)} editMode={editMode} style={periodStyle} />
                </div>
                <div style={entrySub}>
                  <InlineField value={e.institution} onSave={(v) => updateEdu({ institution: v })} ariaLabel={`Instituição ${i + 1}`} editMode={editMode} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Skills — text mode */}
      {sections.skills && (resume.skills?.technical?.length > 0 || resume.skills?.soft?.length > 0) && (
        <div style={{ marginBottom: 12 }}>
          <div style={sectionTitle}>{L.skills}</div>
          {resolvedGroups.map((g, i) => (
            <p key={i} style={{ fontSize: '9.3pt', color: '#333', lineHeight: 1.42, marginBottom: 2 }}>
              <strong style={{ color: '#111827' }}>{g.name}:</strong>{' '}{g.skills.join(', ')}
            </p>
          ))}
          {(resume.skills?.soft?.filter(Boolean).length ?? 0) > 0 && (
            <p style={{ fontSize: '9.3pt', color: '#333', lineHeight: 1.42, marginBottom: 2 }}>
              <strong style={{ color: '#111827' }}>Comportamentais:</strong>{' '}{resume.skills!.soft!.filter(Boolean).join(', ')}
            </p>
          )}
        </div>
      )}

      {/* Projects */}
      {sections.projects && resume.projects?.filter(pr => pr.name).length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={sectionTitle}>{L.projects}</div>
          {resume.projects.filter(pr => pr.name).map((pr, i) => (
            <div key={i} style={entryStyle}>
              <strong style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1a1a1a' }}>{pr.name}</strong>
              {(pr.technologies?.filter(Boolean).length ?? 0) > 0 && <p style={{ fontSize: '8.5pt', color: '#777', marginTop: 1 }}>{pr.technologies!.filter(Boolean).join(' · ')}</p>}
              {pr.description && <p style={{ fontSize: '9.5pt', color: '#555', marginTop: 3 }}>{pr.description}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Awards */}
      {sections.awards && (resume.awards?.filter(Boolean).length ?? 0) > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={sectionTitle}>{L.awards}</div>
          <p style={{ fontSize: '9.5pt', color: '#444' }}>{resume.awards!.filter(Boolean).join(', ')}</p>
        </div>
      )}

      {/* Certifications + Languages */}
      {((sections.certifications && resume.certifications?.length > 0) || (sections.languages && resume.languages?.length > 0)) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
          {sections.certifications && resume.certifications?.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={sectionTitle}>{L.certifications}</div>
              <ul style={{ paddingLeft: 16 }}>
                {resume.certifications.filter(Boolean).map((c, i) => <li key={i} style={{ fontSize: '9pt', color: '#444', marginBottom: 2 }}>{c}</li>)}
              </ul>
            </div>
          )}
          {sections.languages && resume.languages?.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={sectionTitle}>{L.languages}</div>
              <p style={{ fontSize: '9.5pt', color: '#444' }}>{resume.languages.filter(Boolean).map(l => formatLang(l)).join(' · ')}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── EUROPASS template ───────────────────────────────────────────────────────────

function EuropassTemplate({ resume, color, sections, onChange, editMode, skillGroups, lang }: Omit<CvPreviewEditableProps, 'template'>) {
  const L = LABELS[lang ?? 'PT_BR'];
  const p = resume.personalInfo;

  const resolvedGroups: SkillDisplayGroup[] = skillGroups?.length
    ? skillGroups.filter(g => g.skills.length > 0)
    : groupSkillsForDisplay([...(resume.skills?.technical ?? [])].filter(Boolean));

  const pageStyle: CSSProperties = {
    fontFamily: "'DM Sans', sans-serif", fontSize: '10.5pt',
    color: '#2d2a26', background: '#fff', lineHeight: 1.5,
    padding: '14mm 18mm', boxSizing: 'border-box', minHeight: '100%',
  };
  const labelCell: CSSProperties = {
    width: 130, minWidth: 130, textAlign: 'right',
    paddingRight: 14, paddingTop: 6, paddingBottom: 10,
    fontSize: '9pt', fontWeight: 700, color: '#1a1a1a', lineHeight: 1.35, flexShrink: 0,
  };
  const contentCell: CSSProperties = { flex: 1, paddingTop: 6, paddingBottom: 10, fontSize: '9.5pt', color: '#333', lineHeight: 1.45, minWidth: 0 };
  const sepStyle: CSSProperties = { height: 1, background: '#e0e0e0', margin: '2px 0 4px' };
  const epEntry: CSSProperties = { marginBottom: 9 };
  const epHeader: CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' };
  const epRole: CSSProperties = { fontSize: '10pt', fontWeight: 700, color: '#1a1a1a' };
  const epPeriod: CSSProperties = { fontSize: '8.5pt', color: '#777', whiteSpace: 'nowrap', flexShrink: 0 };
  const epSub: CSSProperties = { fontSize: '9pt', color: '#555', fontStyle: 'italic', marginTop: 2 };
  const skillCat: CSSProperties = { fontSize: '7.5pt', fontWeight: 800, letterSpacing: '1.2px', textTransform: 'uppercase', color: color.accentDark, marginBottom: 3 };
  const skillGrid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '2px 10px', fontSize: '9pt', color: '#333', marginBottom: 2 };

  const rows: { key: string; node: React.ReactNode }[] = [];

  rows.push({ key: 'contact', node: (
    <div style={{ display: 'flex' }}>
      <div style={labelCell}>{L.personalInfo}</div>
      <div style={{ ...contentCell, fontSize: '9pt' }}>
        {p.location && <div>&#9717; {p.location}</div>}
        {p.phone && <div>&#9742; {p.phone}</div>}
        {p.email && <div>&#9993; {p.email}</div>}
        {p.linkedin && <div>in {displayContactUrl(p.linkedin) || p.linkedin}</div>}
        {p.github && <div>&#9653; {displayContactUrl(p.github) || p.github}</div>}
      </div>
    </div>
  )});

  if (sections.summary) {
    rows.push({ key: 'summary', node: (
      <div style={{ display: 'flex' }}>
        <div style={labelCell}>{L.profile}</div>
        <div style={contentCell}>
          <div style={{ fontSize: '9.5pt', color: '#444', lineHeight: 1.6 }}>
            <InlineField value={resume.summary ?? ''} onSave={(v: string) => onChange({ ...resume, summary: v })} multiline ariaLabel="Resumo" className="block" editMode={editMode} />
          </div>
        </div>
      </div>
    )});
  }

  if (sections.education && resume.education?.length > 0) {
    rows.push({ key: 'education', node: (
      <div style={{ display: 'flex' }}>
        <div style={labelCell}>{L.educationLong}</div>
        <div style={contentCell}>
          {resume.education.map((e, i) => {
            const updateEdu = (fields: Partial<typeof e>) => {
              const updated = resume.education.map((edu, idx) => idx === i ? { ...edu, ...fields } : edu);
              onChange({ ...resume, education: updated });
            };
            return (
              <div key={i} style={epEntry}>
                <div style={epHeader}>
                  <span style={epRole}>
                    {editMode ? (
                      <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                        <InlineField value={e.degree} onSave={(v) => updateEdu({ degree: v })} ariaLabel={`Grau ${i + 1}`} editMode={editMode} />
                        <span style={{ opacity: 0.5, fontSize: '0.85em' }}>({L.inPrep}</span>
                        <InlineField value={e.fieldOfStudy} onSave={(v) => updateEdu({ fieldOfStudy: v })} ariaLabel={`Área ${i + 1}`} editMode={editMode} />
                        <span style={{ opacity: 0.5, fontSize: '0.85em' }}>)</span>
                      </span>
                    ) : (
                      `${e.degree}${e.fieldOfStudy ? ` (${e.fieldOfStudy})` : ''}`
                    )}
                  </span>
                  <InlineDateEditor startMonth={e.startMonth} startYear={e.startYear} endMonth={e.endMonth} endYear={e.endYear} onChange={(fields) => updateEdu(fields)} editMode={editMode} style={epPeriod} />
                </div>
                <div style={epSub}>
                  <InlineField value={e.institution} onSave={(v) => updateEdu({ institution: v })} ariaLabel={`Instituição ${i + 1}`} editMode={editMode} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    )});
  }

  if (sections.experience && resume.experiences?.length > 0) {
    rows.push({ key: 'experience', node: (
      <div style={{ display: 'flex' }}>
        <div style={labelCell}>{L.experienceLong}</div>
        <div style={contentCell}>
          {resume.experiences.map((e, i) => (
            <div key={i} style={epEntry}>
              <div style={epHeader}>
                <span style={epRole}>
                  <InlineField value={e.role || ''} onSave={(v) => { const upd = resume.experiences.map((exp, idx) => idx === i ? { ...exp, role: v } : exp); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Cargo ${i + 1}`} editMode={editMode} />
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                  <InlineDateEditor startMonth={e.startMonth} startYear={e.startYear} endMonth={e.endMonth} endYear={e.endYear} onChange={(fields) => { const upd = resume.experiences.map((exp, idx) => idx === i ? { ...exp, ...fields } : exp); onChange({ ...resume, experiences: upd }); }} editMode={editMode} style={epPeriod} />
                  {editMode && resume.experiences.length > 1 && (
                    <div style={{ display: 'flex', gap: 2 }}>
                      {i > 0 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, -1) })} style={moveBtn} title="Mover para cima">↑</button>}
                      {i < resume.experiences.length - 1 && <button onClick={() => onChange({ ...resume, experiences: moveExp(resume.experiences, i, 1) })} style={moveBtn} title="Mover para baixo">↓</button>}
                    </div>
                  )}
                </div>
              </div>
              <div style={epSub}>
                <InlineField value={e.company || ''} onSave={(v) => { const upd = resume.experiences.map((exp, idx) => idx === i ? { ...exp, company: v } : exp); onChange({ ...resume, experiences: upd }); }} ariaLabel={`Empresa ${i + 1}`} editMode={editMode} />
              </div>
              {(e.description?.filter(Boolean).length ?? 0) > 0 && (
                <ul style={{ marginTop: 4, paddingLeft: 16 }}>
                  {e.description!.filter(Boolean).map((d, j) => (
                    <li key={j} style={{ fontSize: '9.5pt', color: '#444', marginBottom: 2 }}>
                      <InlineField value={d} onSave={(v) => { const newDesc = e.description!.map((orig, idx) => idx === j ? v : orig); const upd = resume.experiences.map((exp, idx) => idx === i ? { ...exp, description: newDesc } : exp); onChange({ ...resume, experiences: upd }); }} multiline ariaLabel={`Bullet ${j + 1} exp ${i + 1}`} editMode={editMode} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    )});
  }

  if (sections.projects && resume.projects?.filter(pr => pr.name).length > 0) {
    rows.push({ key: 'projects', node: (
      <div style={{ display: 'flex' }}>
        <div style={labelCell}>{L.projects}</div>
        <div style={contentCell}>
          {resume.projects.filter(pr => pr.name).map((pr, i) => (
            <div key={i} style={epEntry}>
              <div style={epRole}>{pr.name}</div>
              {(pr.technologies?.filter(Boolean).length ?? 0) > 0 && <div style={{ fontSize: '8.5pt', color: '#777', marginTop: 1 }}>{pr.technologies!.filter(Boolean).join(' · ')}</div>}
              {pr.description && <p style={{ fontSize: '9pt', color: '#555', marginTop: 2 }}>{pr.description}</p>}
            </div>
          ))}
        </div>
      </div>
    )});
  }

  const hasSkills = sections.skills && (resolvedGroups.length > 0 || (resume.skills?.soft?.filter(Boolean).length ?? 0) > 0);
  const hasLangs = sections.languages && (resume.languages?.filter(Boolean).length ?? 0) > 0;
  const hasCerts = sections.certifications && (resume.certifications?.filter(Boolean).length ?? 0) > 0;

  if (hasSkills || hasLangs || hasCerts) {
    rows.push({ key: 'skills', node: (
      <div style={{ display: 'flex' }}>
        <div style={labelCell}>{L.skills}</div>
        <div style={contentCell}>
          {hasSkills && resolvedGroups.map((g, i) => (
            <React.Fragment key={i}>
              <div style={{ ...skillCat, marginTop: i === 0 ? 0 : 6 }}>&#9432; {g.name.toUpperCase()}</div>
              <div style={skillGrid}>{g.skills.map((s, j) => <span key={j}>{s}</span>)}</div>
            </React.Fragment>
          ))}
          {hasSkills && (resume.skills?.soft?.filter(Boolean).length ?? 0) > 0 && (
            <>
              <div style={{ ...skillCat, marginTop: resolvedGroups.length > 0 ? 6 : 0 }}>&#9432; COMPORTAMENTAIS</div>
              <div style={skillGrid}>{resume.skills!.soft!.filter(Boolean).map((s, i) => <span key={i}>{s}</span>)}</div>
            </>
          )}
          {hasLangs && (
            <>
              <div style={{ ...skillCat, marginTop: hasSkills ? 6 : 0 }}>&#9432; {L.languages.toUpperCase()}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '4px 10px', fontSize: '9pt', color: '#333' }}>
                {resume.languages.filter(Boolean).map((l, i) => {
                  const lvl = l.level != null ? (L.levelLabels[l.level] ?? l.level) : null;
                  return (
                    <div key={i}>
                      <div style={{ fontWeight: 600, color: '#1a1a1a' }}>{l.name}</div>
                      {lvl && <div style={{ fontSize: '8.5pt', color: '#666' }}>{lvl}</div>}
                    </div>
                  );
                })}
              </div>
            </>
          )}
          {hasCerts && (
            <>
              <div style={{ ...skillCat, marginTop: (hasSkills || hasLangs) ? 6 : 0 }}>&#9432; {L.certifications.toUpperCase()}</div>
              <ul style={{ marginTop: 2, paddingLeft: 16 }}>
                {resume.certifications!.filter(Boolean).map((c, i) => <li key={i} style={{ fontSize: '9pt', color: '#444', marginBottom: 2 }}>{c}</li>)}
              </ul>
            </>
          )}
        </div>
      </div>
    )});
  }

  if (sections.awards && (resume.awards?.filter(Boolean).length ?? 0) > 0) {
    rows.push({ key: 'awards', node: (
      <div style={{ display: 'flex' }}>
        <div style={labelCell}>{L.awards}</div>
        <div style={contentCell}>
          <p style={{ fontSize: '9.5pt', color: '#444' }}>{resume.awards!.filter(Boolean).join(' · ')}</p>
        </div>
      </div>
    )});
  }

  return (
    <div style={pageStyle}>
      <div style={{ textAlign: 'center', marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid #d0d0d0' }}>
        <div style={{ fontSize: '21pt', fontWeight: 700, color: '#1a1a1a', letterSpacing: '-0.3px' }}>
          <InlineField value={p.name || ''} onSave={(v: string) => onChange({ ...resume, personalInfo: { ...p, name: v } })} ariaLabel="Nome" editMode={editMode} placeholder="Nome Completo" />
        </div>
        {(p.title || editMode) && (
          <div style={{ fontSize: '11pt', color: '#555', fontWeight: 500, marginTop: 4 }}>
            <InlineField value={p.title ?? ''} onSave={(v: string) => onChange({ ...resume, personalInfo: { ...p, title: v } })} ariaLabel="Cargo" editMode={editMode} placeholder="Cargo Profissional" />
          </div>
        )}
      </div>
      {rows.map((r, i) => (
        <React.Fragment key={r.key}>
          {i > 0 && <div style={sepStyle} />}
          {r.node}
        </React.Fragment>
      ))}
    </div>
  );
}

// ── Main export ─────────────────────────────────────────────────────────────────

export function CvPreviewEditable({ resume, template, color, sections, onChange, editMode, skillGroups, lang }: CvPreviewEditableProps) {
  switch (template) {
    case 'ats':
      return <AtsTemplate resume={resume} sections={sections} color={color} onChange={onChange} editMode={editMode} skillGroups={skillGroups} lang={lang} />;
    case 'classic':
      return <ClassicTemplate resume={resume} sections={sections} color={color} onChange={onChange} editMode={editMode} skillGroups={skillGroups} lang={lang} />;
    case 'modern':
      return <ModernTemplate resume={resume} sections={sections} color={color} onChange={onChange} editMode={editMode} skillGroups={skillGroups} lang={lang} />;
    case 'minimal':
      return <MinimalTemplate resume={resume} sections={sections} color={color} onChange={onChange} editMode={editMode} skillGroups={skillGroups} lang={lang} />;
    case 'tech':
      return <TechTemplate resume={resume} sections={sections} color={color} onChange={onChange} editMode={editMode} skillGroups={skillGroups} lang={lang} />;
    case 'executive':
      return <ExecutiveTemplate resume={resume} sections={sections} color={color} onChange={onChange} editMode={editMode} skillGroups={skillGroups} lang={lang} />;
    case 'europass':
      return <EuropassTemplate resume={resume} sections={sections} color={color} onChange={onChange} editMode={editMode} skillGroups={skillGroups} lang={lang} />;
  }
}
