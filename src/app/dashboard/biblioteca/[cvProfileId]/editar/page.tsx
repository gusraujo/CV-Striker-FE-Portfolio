'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getCvProfile, updateCvProfile } from '@/lib/api';
import {
  CvProfile,
  Experience,
  Education,
  ResumeVariantData,
  CV_AREAS,
  CvSeniority,
  CV_SENIORITY_LABELS,
} from '@/lib/types';
import { getSafeErrorMessage } from '@/lib/error-messages';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { Icon } from '@/components/shared/Icon';

// ── Helpers ───────────────────────────────────────────────────────────

function emptyExperience(): Experience {
  return { company: '', role: '', startMonth: '', startYear: '', endMonth: '', endYear: '', description: [], technologies: [] };
}

function emptyEducation(): Education {
  return { institution: '', degree: '', fieldOfStudy: '', startMonth: '', startYear: '', endMonth: '', endYear: '' };
}

function emptyResumeData(): ResumeVariantData {
  return { summary: '', skills: { technical: [], soft: [] }, experiences: [], education: [], certifications: [], awards: [], languages: [], projects: [] };
}

// ── Mini field components ─────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-semibold text-dark/40 uppercase mb-1">{children}</label>;
}

function FieldInput({ label, value, onChange, placeholder, maxLength, type = 'text', disabled }: {
  label?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; maxLength?: number; type?: string; disabled?: boolean;
}) {
  return (
    <div>
      {label && <FieldLabel>{label}</FieldLabel>}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        disabled={disabled}
        className="w-full"
      />
    </div>
  );
}

function ChipInput({ label, values, onChange, placeholder }: {
  label: string; values: string[]; onChange: (vals: string[]) => void; placeholder?: string;
}) {
  const [input, setInput] = useState('');

  const add = (raw: string) => {
    const v = raw.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setInput('');
  };

  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div
        className="flex flex-wrap gap-1.5 min-h-[44px] rounded-xl border border-border bg-surface px-3 py-2 focus-within:ring-2 focus-within:ring-accent/20 focus-within:border-accent cursor-text"
        onClick={() => document.getElementById(`chip-input-${label.replace(/\s/g, '_')}`)?.focus()}
      >
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold" style={{ background: 'var(--color-accent-subtle)', color: 'var(--color-accent)' }}>
            {v}
            <button type="button" onClick={() => onChange(values.filter((k) => k !== v))} className="hover:opacity-70">
              <Icon name="X" size={10} strokeWidth={2.5} />
            </button>
          </span>
        ))}
        <input
          id={`chip-input-${label.replace(/\s/g, '_')}`}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(input); }
            else if (e.key === 'Backspace' && !input && values.length > 0) onChange(values.slice(0, -1));
          }}
          onBlur={() => input && add(input)}
          placeholder={values.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[100px] bg-transparent text-sm outline-none text-dark placeholder:text-muted/50"
        />
      </div>
    </div>
  );
}

// ── Experience editor ─────────────────────────────────────────────────

function ExperienceEditor({ exp, onChange, onRemove }: {
  exp: Experience; onChange: (e: Experience) => void; onRemove: () => void;
}) {
  const update = (partial: Partial<Experience>) => onChange({ ...exp, ...partial });

  return (
    <div className="rounded-xl border border-border bg-surface-muted p-4 space-y-3">
      <div className="flex justify-between items-start">
        <p className="text-sm font-semibold text-dark">{exp.company || exp.role || 'Nova experiência'}</p>
        <button type="button" onClick={onRemove} className="text-muted hover:text-danger transition-colors p-1">
          <Icon name="X" size={14} strokeWidth={2.2} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FieldInput label="Empresa" value={exp.company} onChange={(v) => update({ company: v })} placeholder="Nome da empresa" />
        <FieldInput label="Cargo" value={exp.role} onChange={(v) => update({ role: v })} placeholder="Título do cargo" />
      </div>
      <div className="grid grid-cols-4 gap-2">
        <FieldInput label="Mês início" value={exp.startMonth} onChange={(v) => update({ startMonth: v })} placeholder="MM" maxLength={2} />
        <FieldInput label="Ano início" value={exp.startYear} onChange={(v) => update({ startYear: v })} placeholder="AAAA" maxLength={4} />
        <FieldInput label="Mês fim" value={exp.endMonth} onChange={(v) => update({ endMonth: v })} placeholder="MM / atual" maxLength={10} />
        <FieldInput label="Ano fim" value={exp.endYear} onChange={(v) => update({ endYear: v })} placeholder="AAAA" maxLength={4} />
      </div>
      <div>
        <FieldLabel>Descrição (uma linha por item)</FieldLabel>
        <textarea
          value={exp.description.join('\n')}
          onChange={(e) => update({ description: e.target.value.split('\n') })}
          placeholder="• Desenvolveu feature X que reduziu latência em 30%..."
          rows={3}
          className="w-full"
        />
      </div>
      <ChipInput label="Tecnologias" values={exp.technologies} onChange={(v) => update({ technologies: v })} placeholder="Java, React, PostgreSQL..." />
    </div>
  );
}

// ── Education editor ──────────────────────────────────────────────────

function EducationEditor({ edu, onChange, onRemove }: {
  edu: Education; onChange: (e: Education) => void; onRemove: () => void;
}) {
  const update = (partial: Partial<Education>) => onChange({ ...edu, ...partial });

  return (
    <div className="rounded-xl border border-border bg-surface-muted p-4 space-y-3">
      <div className="flex justify-between items-start">
        <p className="text-sm font-semibold text-dark">{edu.institution || edu.degree || 'Nova formação'}</p>
        <button type="button" onClick={onRemove} className="text-muted hover:text-danger transition-colors p-1">
          <Icon name="X" size={14} strokeWidth={2.2} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FieldInput label="Instituição" value={edu.institution} onChange={(v) => update({ institution: v })} placeholder="Nome da instituição" />
        <FieldInput label="Curso/Grau" value={edu.degree} onChange={(v) => update({ degree: v })} placeholder="Bacharelado, MBA..." />
      </div>
      <FieldInput label="Área" value={edu.fieldOfStudy} onChange={(v) => update({ fieldOfStudy: v })} placeholder="Ciência da Computação..." />
      <div className="grid grid-cols-4 gap-2">
        <FieldInput label="Mês início" value={edu.startMonth} onChange={(v) => update({ startMonth: v })} placeholder="MM" maxLength={2} />
        <FieldInput label="Ano início" value={edu.startYear} onChange={(v) => update({ startYear: v })} placeholder="AAAA" maxLength={4} />
        <FieldInput label="Mês fim" value={edu.endMonth} onChange={(v) => update({ endMonth: v })} placeholder="MM" maxLength={2} />
        <FieldInput label="Ano fim" value={edu.endYear} onChange={(v) => update({ endYear: v })} placeholder="AAAA" maxLength={4} />
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────

export default function CvProfileEditorPage() {
  const { cvProfileId } = useParams<{ cvProfileId: string }>();

  const [profile, setProfile] = useState<CvProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Editable fields
  const [name, setName] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [area, setArea] = useState('');
  const [seniority, setSeniority] = useState('');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [resumeData, setResumeData] = useState<ResumeVariantData>(emptyResumeData());

  const originalRef = useRef<string>('');

  useEffect(() => {
    getCvProfile(cvProfileId)
      .then((p) => {
        setProfile(p);
        setName(p.name ?? '');
        setTargetRole(p.targetRole ?? '');
        setArea(p.area ?? '');
        setSeniority(p.seniority ?? '');
        setKeywords(p.priorityKeywords ?? []);
        const data = p.resumeData ?? emptyResumeData();
        setResumeData(data);
        originalRef.current = JSON.stringify({ name: p.name, targetRole: p.targetRole, area: p.area, seniority: p.seniority, keywords: p.priorityKeywords, resumeData: data });
      })
      .catch(() => setError('Não foi possível carregar este currículo.'))
      .finally(() => setLoading(false));
  }, [cvProfileId]);

  const updateRd = useCallback((partial: Partial<ResumeVariantData>) => {
    setResumeData((prev) => ({ ...prev, ...partial }));
    setDirty(true);
  }, []);

  useEffect(() => {
    if (!profile) return;
    const current = JSON.stringify({ name, targetRole, area, seniority, keywords, resumeData });
    setDirty(current !== originalRef.current);
  }, [name, targetRole, area, seniority, keywords, resumeData, profile]);

  const handleSave = async () => {
    if (!name.trim()) { setSaveError('O nome da variação é obrigatório.'); return; }
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await updateCvProfile(cvProfileId, {
        name: name.trim(),
        targetRole: targetRole.trim() || null,
        area: area || null,
        seniority: seniority || null,
        priorityKeywords: keywords,
        resumeData,
      });
      setProfile(updated);
      originalRef.current = JSON.stringify({ name: updated.name, targetRole: updated.targetRole, area: updated.area, seniority: updated.seniority, keywords: updated.priorityKeywords, resumeData: updated.resumeData ?? emptyResumeData() });
      setDirty(false);
      setToast('Currículo salvo!');
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setSaveError(getSafeErrorMessage(err, 'Não foi possível salvar. Tente novamente.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Carregando currículo..." />;

  if (error || !profile) {
    return (
      <div className="space-y-6">
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold text-sm">{error ?? 'Currículo não encontrado.'}</div>
        <Link href="/dashboard/biblioteca" className="text-sm text-accent hover:underline">← Voltar para Meus Currículos</Link>
      </div>
    );
  }

  const isBase = profile.profileType === 'BASE';

  return (
    <div className="space-y-6 pb-16">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 px-6 py-4 rounded-xl shadow-lg font-semibold text-white bg-success animate-fade-up">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/biblioteca" className="flex items-center gap-1.5 text-sm font-medium text-muted hover:text-dark transition-colors">
            <Icon name="ChevronLeft" size={16} strokeWidth={2} />
            Meus Currículos
          </Link>
          <span className="text-border">/</span>
          <span className="text-sm font-semibold text-dark truncate max-w-xs">{profile.name}</span>
          {isBase && (
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full text-white" style={{ background: 'var(--color-accent)' }}>⭐ Base</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {dirty && <span className="text-xs text-muted font-medium">Alterações não salvas</span>}
          <Button variant="primary" size="md" onClick={handleSave} isLoading={saving} disabled={saving || !dirty}>
            <Icon name="Save" size={15} strokeWidth={2} />
            Salvar
          </Button>
        </div>
      </div>

      {saveError && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 text-danger text-sm font-semibold flex items-center gap-2">
          <Icon name="AlertCircle" size={15} strokeWidth={2} className="shrink-0" />
          {saveError}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Coluna principal */}
        <div className="xl:col-span-2 space-y-6">
          {/* Resumo */}
          <Card hoverable={false}>
            <h3 className="text-base font-bold text-dark mb-4">Resumo profissional</h3>
            <div>
              <FieldLabel>Resumo</FieldLabel>
              <textarea
                value={resumeData.summary}
                onChange={(e) => updateRd({ summary: e.target.value })}
                placeholder="Profissional com X anos de experiência em..."
                rows={4}
                className="w-full"
              />
            </div>
          </Card>

          {/* Habilidades */}
          <Card hoverable={false}>
            <h3 className="text-base font-bold text-dark mb-4">Habilidades</h3>
            <div className="space-y-4">
              <ChipInput
                label="Técnicas"
                values={resumeData.skills.technical}
                onChange={(v) => updateRd({ skills: { ...resumeData.skills, technical: v } })}
                placeholder="Java, Python, React, SQL..."
              />
              <ChipInput
                label="Interpessoais"
                values={resumeData.skills.soft}
                onChange={(v) => updateRd({ skills: { ...resumeData.skills, soft: v } })}
                placeholder="Liderança, comunicação, gestão..."
              />
            </div>
          </Card>

          {/* Experiências */}
          <Card hoverable={false}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-dark">Experiências</h3>
              <button
                type="button"
                onClick={() => updateRd({ experiences: [...resumeData.experiences, emptyExperience()] })}
                className="flex items-center gap-1.5 text-sm font-bold text-accent hover:underline"
              >
                <Icon name="Plus" size={14} strokeWidth={2.5} />
                Adicionar
              </button>
            </div>
            {resumeData.experiences.length === 0 ? (
              <p className="text-sm text-muted text-center py-4">Nenhuma experiência adicionada.</p>
            ) : (
              <div className="space-y-4">
                {resumeData.experiences.map((exp, i) => (
                  <ExperienceEditor
                    key={i}
                    exp={exp}
                    onChange={(updated) => {
                      const exps = [...resumeData.experiences];
                      exps[i] = updated;
                      updateRd({ experiences: exps });
                    }}
                    onRemove={() => updateRd({ experiences: resumeData.experiences.filter((_, j) => j !== i) })}
                  />
                ))}
              </div>
            )}
          </Card>

          {/* Formação */}
          <Card hoverable={false}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-dark">Formação acadêmica</h3>
              <button
                type="button"
                onClick={() => updateRd({ education: [...resumeData.education, emptyEducation()] })}
                className="flex items-center gap-1.5 text-sm font-bold text-accent hover:underline"
              >
                <Icon name="Plus" size={14} strokeWidth={2.5} />
                Adicionar
              </button>
            </div>
            {resumeData.education.length === 0 ? (
              <p className="text-sm text-muted text-center py-4">Nenhuma formação adicionada.</p>
            ) : (
              <div className="space-y-4">
                {resumeData.education.map((edu, i) => (
                  <EducationEditor
                    key={i}
                    edu={edu}
                    onChange={(updated) => {
                      const edus = [...resumeData.education];
                      edus[i] = updated;
                      updateRd({ education: edus });
                    }}
                    onRemove={() => updateRd({ education: resumeData.education.filter((_, j) => j !== i) })}
                  />
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Sidebar: metadados de foco */}
        <div className="space-y-6">
          <Card hoverable={false}>
            <h3 className="text-base font-bold text-dark mb-4">
              {isBase ? 'Currículo Base' : 'Foco desta variação'}
            </h3>
            <div className="space-y-4">
              <FieldInput
                label="Nome"
                value={name}
                onChange={(v) => { setName(v); setDirty(true); }}
                placeholder="Ex: Backend Java Sênior"
                maxLength={80}
              />
              <FieldInput
                label="Cargo alvo"
                value={targetRole}
                onChange={(v) => { setTargetRole(v); setDirty(true); }}
                placeholder="Ex: Engenheiro de Software Backend"
                maxLength={100}
              />
              <div>
                <FieldLabel>Área</FieldLabel>
                <select
                  value={area}
                  onChange={(e) => { setArea(e.target.value); setDirty(true); }}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm font-medium text-dark focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                >
                  <option value="">Selecione...</option>
                  {CV_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <FieldLabel>Senioridade</FieldLabel>
                <select
                  value={seniority}
                  onChange={(e) => { setSeniority(e.target.value); setDirty(true); }}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm font-medium text-dark focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                >
                  <option value="">Selecione...</option>
                  {(Object.keys(CV_SENIORITY_LABELS) as CvSeniority[]).map((s) => (
                    <option key={s} value={s}>{CV_SENIORITY_LABELS[s]}</option>
                  ))}
                </select>
              </div>
              {!isBase && (
                <ChipInput
                  label="Keywords prioritárias"
                  values={keywords}
                  onChange={(v) => { setKeywords(v); setDirty(true); }}
                  placeholder="Java, Spring Boot..."
                />
              )}
            </div>
          </Card>

          {/* Info card */}
          <div className="rounded-xl border border-border p-4 text-sm text-muted space-y-2">
            <p className="font-semibold text-dark">
              {isBase ? '⭐ Currículo Base' : '📄 Variação'}
            </p>
            <p>{isBase ? 'Alterações no Base não afetam variações automaticamente.' : 'Esta variação é independente do Base após a criação.'}</p>
            {profile.isOutdated && (
              <p className="font-semibold" style={{ color: '#b45309' }}>
                ⚠️ O Currículo Base foi atualizado desde a última sincronização.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
