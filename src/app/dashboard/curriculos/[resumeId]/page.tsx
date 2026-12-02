'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { getResume, updateResume, organizeResumeSkills, importResumeFromPdf, ApiError } from '@/lib/api';
import { Resume, Experience, Education, Project, Language, LanguageLevel } from '@/lib/types';
import { Icon } from '@/components/shared/Icon';
import { sanitizeResumeDraftForSave, validateResumeDraft, type FieldErrorMap } from '@/lib/cv-form-validation';
import { SkillGroupEditor } from '@/components/dashboard/curriculos/SkillGroupEditor';
import {
  type SkillGroup,
  autoGroupSkills,
  flattenGroups,
  loadSkillGroups,
  saveSkillGroups,
  clearSkillGroups,
} from '@/lib/skill-grouping';

const LINKEDIN_IMPORT_NOTE_KEY = 'cv-striker-linkedin-import-note';

// ── Shared field components ───────────────────────────────────────────────

function FieldInput({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  error,
  fieldPath,
  inputMode,
  maxLength,
}: {
  label: string;
  value: string | null | undefined;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  error?: string;
  fieldPath?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  maxLength?: number;
}) {
  return (
    <div data-field-path={fieldPath}>
      <label className="block text-xs font-semibold text-dark/40 uppercase mb-1">{label}</label>
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        className={`w-full border rounded-xl px-3 py-2 text-sm text-dark focus:outline-none transition-colors ${
          error
            ? 'border-danger/40 bg-danger/5 focus:border-danger focus:ring-2 focus:ring-danger/15'
            : 'border-border focus:border-accent focus:ring-2 focus:ring-accent/20'
        }`}
      />
      <FieldMessage error={error} />
    </div>
  );
}

function TagInput({
  label,
  value,
  onChange,
  placeholder,
  error,
  fieldPath,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  error?: string;
  fieldPath?: string;
}) {
  const [inputVal, setInputVal] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const addTag = (tag: string) => {
    const trimmed = tag.trim();
    if (!trimmed) {
      setLocalError('Digite um item antes de adicionar.');
      return;
    }
    if (trimmed.length < 2) {
      setLocalError('Use pelo menos 2 caracteres por item.');
      return;
    }
    if (value.some((v) => v.toLowerCase() === trimmed.toLowerCase())) {
      setLocalError(`"${trimmed}" já foi adicionado.`);
      return;
    }
    onChange([...value, trimmed]);
    setInputVal('');
    setLocalError(null);
  };

  const removeTag = (tag: string) => {
    onChange(value.filter((v) => v !== tag));
    inputRef.current?.focus();
    setLocalError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(inputVal);
    } else if (e.key === 'Backspace' && inputVal === '' && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  };

  return (
    <div data-field-path={fieldPath}>
      {label && <label className="block text-xs font-semibold text-dark/40 uppercase mb-2">{label}</label>}
      <div
        className={`min-h-[44px] w-full border rounded-xl px-2.5 py-2 flex flex-wrap gap-1.5 items-center cursor-text transition-all ${
          error || localError
            ? 'border-danger/40 bg-danger/5 focus-within:border-danger focus-within:ring-2 focus-within:ring-danger/15'
            : 'border-border focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15'
        }`}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((v) => (
          <span
            key={v}
            className="inline-flex items-center gap-1.5 bg-accent/10 text-accent text-xs font-semibold px-2.5 py-1 rounded-lg"
          >
            {v}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); removeTag(v); }}
              aria-label={`Remover ${v}`}
              className="w-5 h-5 rounded-full bg-accent/20 hover:bg-red-100 hover:text-red-500 flex items-center justify-center text-xs font-bold transition-colors"
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={inputVal}
          onChange={(e) => {
            setInputVal(e.target.value);
            if (localError) setLocalError(null);
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => { if (inputVal.trim()) addTag(inputVal); }}
          placeholder={value.length === 0 ? (placeholder ?? 'Digite e pressione Enter…') : ''}
          className="flex-1 min-w-[140px] outline-none bg-transparent text-sm text-dark placeholder:text-dark/30 py-0.5"
        />
      </div>
      <FieldMessage error={error ?? localError} hint="Enter ou vírgula para adicionar · Backspace para remover" />
    </div>
  );
}

function FieldMessage({ error, hint }: { error?: string | null; hint?: string }) {
  if (error) {
    return <p className="mt-1.5 text-[11px] font-medium text-danger">{error}</p>;
  }

  if (hint) {
    return <p className="mt-1.5 text-[11px] text-dark/30">{hint}</p>;
  }

  return null;
}

// ── LanguageInput ─────────────────────────────────────────────────────────

const LANGUAGE_LEVELS: { value: LanguageLevel; label: string }[] = [
  { value: 'BASICO', label: 'Básico' },
  { value: 'INTERMEDIARIO', label: 'Intermediário' },
  { value: 'AVANCADO', label: 'Avançado' },
  { value: 'FLUENTE', label: 'Fluente' },
  { value: 'NATIVO', label: 'Nativo' },
];

const COMMON_LANGUAGES = [
  'Inglês', 'Espanhol', 'Português', 'Mandarim', 'Francês',
  'Alemão', 'Italiano', 'Japonês', 'Árabe', 'Russo',
  'Coreano', 'Hindi', 'Holandês', 'Polonês', 'Turco',
];

const inputStyle: React.CSSProperties = {
  color: '#1f2937',
  backgroundColor: '#ffffff',
};

function LevelSelect({
  value,
  onChange,
  size = 'md',
}: {
  value: LanguageLevel;
  onChange: (v: LanguageLevel) => void;
  size?: 'sm' | 'md';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = LANGUAGE_LEVELS.find((l) => l.value === value);

  return (
    <div ref={ref} className="relative" style={{ flexShrink: 0 }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className={`flex items-center justify-between gap-2 border border-border rounded-xl bg-white focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 ${size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-2 text-sm'}`}
        style={{ color: '#1f2937', width: size === 'sm' ? 'auto' : '9rem' }}
      >
        <span>{current?.label}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 0.15s' }}>
          <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul className="absolute z-50 top-full mt-1 left-0 bg-white rounded-xl shadow-lg border border-border overflow-hidden" style={{ minWidth: '100%' }}>
          {LANGUAGE_LEVELS.map((l) => (
            <li
              key={l.value}
              onMouseDown={() => { onChange(l.value); setOpen(false); }}
              className={`px-4 py-2.5 text-sm cursor-pointer transition-colors ${l.value === value ? 'bg-accent text-white' : 'hover:bg-surface-muted'}`}
              style={l.value !== value ? { color: '#1f2937' } : undefined}
            >
              {l.value === value && <span className="mr-2">✓</span>}{l.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LanguageInput({
  value,
  onChange,
  error,
  fieldPath,
}: {
  value: Language[];
  onChange: (v: Language[]) => void;
  error?: string;
  fieldPath?: string;
}) {
  const [inputName, setInputName] = useState('');
  const [inputLevel, setInputLevel] = useState<LanguageLevel>('INTERMEDIARIO');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const suggestions = COMMON_LANGUAGES.filter(
    (lang) =>
      lang.toLowerCase().includes(inputName.toLowerCase()) &&
      !value.some((l) => l.name.toLowerCase() === lang.toLowerCase())
  );

  const add = (name?: string) => {
    const trimmed = (name ?? inputName).trim();
    if (!trimmed) {
      setLocalError('Informe o idioma antes de adicionar.');
      return;
    }
    if (value.some((l) => l.name.toLowerCase() === trimmed.toLowerCase())) {
      setLocalError(`"${trimmed}" já foi adicionado.`);
      return;
    }
    onChange([...value, { name: trimmed, level: inputLevel }]);
    setInputName('');
    setInputLevel('INTERMEDIARIO');
    setShowSuggestions(false);
    setLocalError(null);
  };

  const remove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
    setLocalError(null);
  };

  const updateLevel = (index: number, level: LanguageLevel) => {
    const updated = [...value];
    updated[index] = { ...updated[index], level };
    onChange(updated);
  };

  return (
    <div className="space-y-3" data-field-path={fieldPath}>
      <div className="flex gap-2 items-center">
        {/* Combobox — ocupa todo o espaço restante */}
        <div className="relative min-w-0 flex-1" ref={wrapperRef}>
          <input
            type="text"
            value={inputName}
            onChange={(e) => {
              setInputName(e.target.value);
              setShowSuggestions(true);
              if (localError) setLocalError(null);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
            placeholder="Ex: Inglês, Espanhol..."
            className={`w-full border rounded-xl px-3 py-2 text-sm focus:outline-none transition-colors ${
              error || localError
                ? 'border-danger/40 bg-danger/5 focus:border-danger focus:ring-2 focus:ring-danger/15'
                : 'border-border focus:border-accent focus:ring-2 focus:ring-accent/20'
            }`}
            style={inputStyle}
          />
          {showSuggestions && suggestions.length > 0 && (
            <ul className="absolute z-50 top-full mt-1 left-0 right-0 bg-white rounded-xl shadow-lg border border-border overflow-hidden">
              {suggestions.slice(0, 6).map((lang) => (
                <li
                  key={lang}
                  onMouseDown={() => add(lang)}
                  className="px-4 py-2.5 text-sm cursor-pointer hover:bg-surface-muted transition-colors"
                  style={{ color: '#1f2937' }}
                >
                  {lang}
                </li>
              ))}
            </ul>
          )}
        </div>

        <LevelSelect value={inputLevel} onChange={setInputLevel} size="md" />

        <button
          type="button"
          onClick={() => add()}
          className="shrink-0 px-4 py-2 bg-accent text-white text-sm font-semibold rounded-xl hover:bg-accent/90 transition-colors"
        >
          Adicionar
        </button>
      </div>

      {value.length > 0 && (
        <div className="space-y-2">
          {value.map((lang, i) => (
            <div key={i} className="flex items-center gap-2 border border-border rounded-xl px-3 py-2 bg-white">
              <span className="flex-1 text-sm font-semibold" style={{ color: '#1f2937' }}>{lang.name}</span>
              <LevelSelect value={lang.level ?? 'INTERMEDIARIO'} onChange={(v) => updateLevel(i, v)} size="sm" />
              <button
                type="button"
                onClick={() => remove(i)}
                aria-label={`Remover ${lang.name}`}
                className="w-6 h-6 rounded-full bg-accent/10 hover:bg-red-100 hover:text-red-500 flex items-center justify-center text-xs font-bold transition-colors text-accent"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      {value.length === 0 && (
        <p className="text-[11px] text-dark/30">Nenhum idioma adicionado.</p>
      )}
      <FieldMessage error={error ?? localError} />
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────

export default function EditResumePage() {
  const params = useParams();
  const resumeId = params.resumeId as string;

  const [_resume, setResume] = useState<Resume | null>(null);
  const [draft, setDraft] = useState<Resume | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [importNote, setImportNote] = useState<string | null>(null);
  const [groups, setGroups] = useState<SkillGroup[]>([]);
  const [useGroupedView, setUseGroupedView] = useState(false);
  const [showOrganizeCta, setShowOrganizeCta] = useState(false);
  const [organizingWithAi, setOrganizingWithAi] = useState(false);
  const [skillGroupNotice, setSkillGroupNotice] = useState<string | null>(null);
  const [importingPdf, setImportingPdf] = useState(false);
  const [pdfImportError, setPdfImportError] = useState<string | null>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const validationErrors = useMemo(() => validateResumeDraft(draft), [draft]);

  useEffect(() => {
    getResume(resumeId)
      .then((r) => {
        setResume(r);
        setDraft(r);
        // Prioridade: backend → localStorage — só ativa view agrupada se já existiam grupos
        if (r.skillGroups && r.skillGroups.length > 0) {
          setGroups(r.skillGroups);
          saveSkillGroups(resumeId, r.skillGroups);
          setUseGroupedView(true);
        } else {
          const saved = loadSkillGroups(resumeId);
          if (saved && saved.length > 0) {
            setGroups(saved);
            setUseGroupedView(true);
          } else {
            const autoGroups = autoGroupSkills(r.skills.technical);
            setGroups(autoGroups);
            if (autoGroups.length > 1) {
              saveSkillGroups(resumeId, autoGroups);
              setUseGroupedView(true);
            }
          }
        }
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          setError('Currículo não encontrado.');
        } else {
          setError('Não foi possível carregar o currículo. Tente novamente.');
        }
      })
      .finally(() => setLoading(false));
  }, [resumeId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const note = window.sessionStorage.getItem(LINKEDIN_IMPORT_NOTE_KEY);
    if (!note) return;
    setImportNote(note);
    setShowOrganizeCta(true);
    window.sessionStorage.removeItem(LINKEDIN_IMPORT_NOTE_KEY);
  }, []);

  const setField = <K extends keyof Resume>(key: K, value: Resume[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSaveSuccess(false);
    setSaveError(null);
  };

  const setExp = (i: number, key: keyof Experience, value: string | string[]) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const exps = [...prev.experiences];
      exps[i] = { ...exps[i], [key]: value };
      return { ...prev, experiences: exps };
    });
    setSaveSuccess(false);
    setSaveError(null);
  };

  const addExp = () => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            experiences: [
              ...prev.experiences,
              { company: '', role: '', startMonth: '', startYear: '', endMonth: '', endYear: '', description: [], technologies: [] },
            ],
          }
        : prev,
    );
  };

  const removeExp = (i: number) => {
    setDraft((prev) => (prev ? { ...prev, experiences: prev.experiences.filter((_, idx) => idx !== i) } : prev));
    setSaveSuccess(false);
    setSaveError(null);
  };

  const setEdu = (i: number, key: keyof Education, value: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const edus = [...prev.education];
      edus[i] = { ...edus[i], [key]: value };
      return { ...prev, education: edus };
    });
    setSaveSuccess(false);
    setSaveError(null);
  };

  const addEdu = () => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            education: [
              ...prev.education,
              { institution: '', degree: '', fieldOfStudy: '', startMonth: '', startYear: '', endMonth: '', endYear: '' },
            ],
          }
        : prev,
    );
  };

  const removeEdu = (i: number) => {
    setDraft((prev) => (prev ? { ...prev, education: prev.education.filter((_, idx) => idx !== i) } : prev));
    setSaveSuccess(false);
    setSaveError(null);
  };

  const setProject = (i: number, key: keyof Project, value: string | string[]) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const projs = [...prev.projects];
      projs[i] = { ...projs[i], [key]: value };
      return { ...prev, projects: projs };
    });
    setSaveSuccess(false);
    setSaveError(null);
  };

  const addProject = () => {
    setDraft((prev) => (prev ? { ...prev, projects: [...prev.projects, { name: '', description: '', technologies: [] }] } : prev));
  };

  const removeProject = (i: number) => {
    setDraft((prev) => (prev ? { ...prev, projects: prev.projects.filter((_, idx) => idx !== i) } : prev));
    setSaveSuccess(false);
    setSaveError(null);
  };

  const handleGroupsChange = (newGroups: SkillGroup[]) => {
    setGroups(newGroups);
    saveSkillGroups(resumeId, newGroups);
    const technical = flattenGroups(newGroups);
    setDraft((prev) => (prev ? { ...prev, skills: { ...prev.skills, technical } } : prev));
    setSkillGroupNotice(null);
    setSaveSuccess(false);
    setSaveError(null);
  };

  const handleOrganizeCta = () => {
    setShowOrganizeCta(false);
    setDraft((prev) => {
      if (!prev) return prev;
      const newGroups = autoGroupSkills(prev.skills.technical);
      setGroups(newGroups);
      saveSkillGroups(resumeId, newGroups);
      setUseGroupedView(true);
      setSkillGroupNotice(null);
      return prev;
    });
  };

  const handleAiOrganize = async () => {
    if (!draft || organizingWithAi) return;
    setOrganizingWithAi(true);
    try {
      const aiGroups = await organizeResumeSkills(resumeId);
      setGroups(aiGroups);
      saveSkillGroups(resumeId, aiGroups);
      setUseGroupedView(true);
      const technical = flattenGroups(aiGroups);
      setDraft((prev) => (prev ? { ...prev, skills: { ...prev.skills, technical } } : prev));
      setSkillGroupNotice(null);
      setSaveSuccess(false);
      setSaveError(null);
    } catch {
      setSkillGroupNotice('Não conseguimos organizar com IA agora. Organizamos automaticamente por categoria para você revisar antes de salvar.');
      setDraft((prev) => {
        if (!prev) return prev;
        const fallback = autoGroupSkills(prev.skills.technical);
        setGroups(fallback);
        saveSkillGroups(resumeId, fallback);
        setUseGroupedView(true);
        return prev;
      });
    } finally {
      setOrganizingWithAi(false);
    }
  };

  const handleEnableGroupedView = () => {
    // Sempre re-gera a partir da lista flat atual para capturar edições feitas em modo simples
    const newGroups = autoGroupSkills(draft?.skills.technical ?? []);
    setGroups(newGroups);
    saveSkillGroups(resumeId, newGroups);
    setUseGroupedView(true);
    setSkillGroupNotice(null);
  };

  const handleDisableGroupedView = () => {
    setUseGroupedView(false);
    clearSkillGroups(resumeId);
    setSkillGroupNotice(null);
  };

  const handlePdfImport = async (file: File) => {
    if (!draft || importingPdf) return;
    if (file.type !== 'application/pdf') { setPdfImportError('Envie um arquivo PDF.'); return; }
    setImportingPdf(true);
    setPdfImportError(null);
    try {
      const extracted = await importResumeFromPdf(resumeId, file);
      setDraft((prev) => prev ? { ...prev, ...extracted, name: prev.name } : prev);
      setImportNote('Dados importados do PDF. Revise e salve quando estiver pronto.');
      setShowOrganizeCta(true);
      setSaveSuccess(false);
      setSaveError(null);
    } catch (err) {
      setPdfImportError(err instanceof Error ? err.message : 'Não foi possível importar o PDF.');
    } finally {
      setImportingPdf(false);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (!draft) return;
    setShowValidationErrors(true);
    const nextErrors = validateResumeDraft(draft);
    if (Object.keys(nextErrors).length > 0) {
      setSaveError('Revise os campos destacados antes de salvar.');
      focusFirstInvalidField(nextErrors);
      return;
    }

    const sanitizedDraft = sanitizeResumeDraftForSave({ ...draft, skillGroups: useGroupedView ? groups : [] });
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const updated = await updateResume(resumeId, sanitizedDraft);
      setResume(updated);
      setDraft(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch {
      setSaveError('Não foi possível salvar as alterações. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const getError = (fieldPath: string) => (showValidationErrors ? validationErrors[fieldPath] : undefined);
  const hasErrorsInSection = (fieldPrefix: string) => showValidationErrors && Object.keys(validationErrors).some((key) => key.startsWith(`${fieldPrefix}.`));

  if (loading) return <LoadingSpinner message="Carregando currículo..." />;
  if (error) return (
    <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold">
      {error}
    </div>
  );
  if (!draft) return null;

  return (
    <div className="space-y-8">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href="/dashboard/biblioteca" className="flex items-center gap-1.5 text-sm font-medium text-dark/50 hover:text-dark transition-colors mb-1 w-fit">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
            Meus Currículos
          </Link>
          <h1 className="text-3xl font-bold leading-tight" style={{ fontFamily: 'var(--font-family-display)', background: 'linear-gradient(135deg, #6b4fff 0%, #7b35b0 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>{draft.name}</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/curriculos/${resumeId}/preview`}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-accent text-accent text-sm font-semibold hover:bg-accent/5 transition-colors"
          >
            <Icon name="Eye" size={14} strokeWidth={2.5} />
            Visualizar CV
          </Link>
          <label
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer select-none ${
              importingPdf ? 'border-border text-muted cursor-not-allowed opacity-60' : 'border-border text-dark hover:bg-surface-muted'
            }`}
          >
            {importingPdf ? (
              <span className="w-4 h-4 border-2 border-muted/30 border-t-muted rounded-full animate-spin" />
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            )}
            {importingPdf ? 'Importando…' : 'Importar PDF'}
            <input
              ref={pdfInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              disabled={importingPdf}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void handlePdfImport(f); }}
            />
          </label>
          <Button variant="primary" size="md" onClick={handleSave} isLoading={saving}>
            Salvar alterações
          </Button>
        </div>
      </div>

      {/* Feedback */}
      {saveSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-green-700 text-sm font-semibold">
          Currículo salvo com sucesso.
        </div>
      )}
      {importNote && (
        <div className="bg-sky/5 border border-sky/20 rounded-xl px-4 py-3 text-sky text-sm font-medium space-y-2">
          <span>{importNote}</span>
          {showOrganizeCta && (
            <div className="flex items-center gap-3">
              <span className="text-sky/80">Skills importadas. Quer organizar por categoria?</span>
              <button
                type="button"
                onClick={handleOrganizeCta}
                className="shrink-0 text-xs font-bold text-sky underline underline-offset-2 hover:text-sky/70 transition-colors"
              >
                Organizar agora
              </button>
              <button
                type="button"
                onClick={() => setShowOrganizeCta(false)}
                className="shrink-0 text-xs text-sky/50 hover:text-sky/70 transition-colors"
              >
                Ignorar
              </button>
            </div>
          )}
        </div>
      )}
      {skillGroupNotice && (
        <div className="bg-warning/10 border border-warning/25 rounded-xl px-4 py-3 text-warning text-sm font-semibold">
          {skillGroupNotice}
        </div>
      )}
      {saveError && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 text-danger text-sm font-semibold">
          {saveError}
        </div>
      )}
      {pdfImportError && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 text-danger text-sm font-semibold flex items-center justify-between">
          {pdfImportError}
          <button onClick={() => setPdfImportError(null)} className="ml-4 text-danger/60 hover:text-danger transition-colors shrink-0">✕</button>
        </div>
      )}

      {/* Nome do currículo */}
      <Card hoverable={false}>
        <h3 className="font-bold text-lg text-dark mb-4">Identificação</h3>
        <FieldInput
          label="Nome do currículo"
          value={draft.name}
          onChange={(v) => setField('name', v)}
          placeholder="Ex: Currículo Dev Fullstack 2025"
          maxLength={80}
          fieldPath="name"
          error={getError('name')}
        />
      </Card>

      {/* Resumo */}
      <Card hoverable={false}>
        <h3 className="font-bold text-lg text-dark mb-4">Resumo Profissional</h3>
        <div data-field-path="summary">
          <label className="block text-xs font-semibold text-dark/40 uppercase mb-1">Resumo</label>
          <textarea
            value={draft.summary}
            onChange={(e) => setField('summary', e.target.value)}
            placeholder="Descreva seu perfil profissional..."
            aria-invalid={getError('summary') ? true : undefined}
            className={`w-full border rounded-xl px-3 py-2 text-sm text-dark focus:outline-none resize-none h-28 transition-colors ${
              getError('summary')
                ? 'border-danger/40 bg-danger/5 focus:border-danger focus:ring-2 focus:ring-danger/15'
                : 'border-border focus:border-accent focus:ring-2 focus:ring-accent/20'
            }`}
          />
          <FieldMessage error={getError('summary')} />
        </div>
      </Card>

      {/* Skills */}
      <Card hoverable={false}>
        <h3 className="font-bold text-lg text-dark mb-4">Skills</h3>
        <div className="space-y-5">
          <div data-field-path="skills.technical">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-dark/40 uppercase">Técnicas</label>
              {useGroupedView ? (
                <button
                  type="button"
                  onClick={handleDisableGroupedView}
                  className="text-[11px] text-dark/40 hover:text-dark transition-colors"
                >
                  ← Lista simples
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleEnableGroupedView}
                  className="text-[11px] font-semibold text-accent hover:text-accent/80 transition-colors"
                >
                  + Organizar por categorias
                </button>
              )}
            </div>
            {useGroupedView ? (
              <SkillGroupEditor
                groups={groups}
                onChange={handleGroupsChange}
                error={getError('skills.technical')}
                onAiOrganize={handleAiOrganize}
                aiOrganizing={organizingWithAi}
              />
            ) : (
              <TagInput
                label=""
                value={draft.skills.technical}
                onChange={(v) => setField('skills', { ...draft.skills, technical: v })}
                placeholder="Ex: React, Node.js, Docker..."
                error={getError('skills.technical')}
                fieldPath="skills.technical"
              />
            )}
          </div>
          <TagInput
            label="Comportamentais"
            value={draft.skills.soft}
            onChange={(v) => setField('skills', { ...draft.skills, soft: v })}
            fieldPath="skills.soft"
          />
        </div>
      </Card>

      {/* Experiences */}
      <Card hoverable={false}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg text-dark">Experiência Profissional</h3>
          <button onClick={addExp} className="text-sm text-accent font-semibold hover:underline">+ Adicionar</button>
        </div>
        <div className="space-y-6">
          {draft.experiences.map((exp, i) => (
            <div
              key={i}
              className={`border rounded-xl p-4 space-y-3 ${hasErrorsInSection(`experiences.${i}`) ? 'border-danger/30 bg-danger/5' : 'border-border'}`}
            >
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-semibold text-dark/40 uppercase">Experiência {i + 1}</span>
                <button onClick={() => removeExp(i)} className="text-xs text-accent hover:underline">Remover</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FieldInput label="Cargo" value={exp.role} onChange={(v) => setExp(i, 'role', v)} fieldPath={`experiences.${i}.role`} error={getError(`experiences.${i}.role`)} />
                <FieldInput label="Empresa" value={exp.company} onChange={(v) => setExp(i, 'company', v)} fieldPath={`experiences.${i}.company`} error={getError(`experiences.${i}.company`)} />
                <FieldInput label="Mês início" value={exp.startMonth} onChange={(v) => setExp(i, 'startMonth', v)} placeholder="01" inputMode="numeric" maxLength={2} fieldPath={`experiences.${i}.startMonth`} error={getError(`experiences.${i}.startMonth`)} />
                <FieldInput label="Ano início" value={exp.startYear} onChange={(v) => setExp(i, 'startYear', v)} placeholder="2020" inputMode="numeric" maxLength={4} fieldPath={`experiences.${i}.startYear`} error={getError(`experiences.${i}.startYear`)} />
                <FieldInput label="Mês fim" value={exp.endMonth} onChange={(v) => setExp(i, 'endMonth', v)} placeholder="Deixe vazio se atual" inputMode="numeric" maxLength={2} fieldPath={`experiences.${i}.endMonth`} error={getError(`experiences.${i}.endMonth`)} />
                <FieldInput label="Ano fim" value={exp.endYear} onChange={(v) => setExp(i, 'endYear', v)} placeholder="Deixe vazio se atual" inputMode="numeric" maxLength={4} fieldPath={`experiences.${i}.endYear`} error={getError(`experiences.${i}.endYear`)} />
              </div>
              <TagInput
                label="Tecnologias"
                value={exp.technologies}
                onChange={(v) => setExp(i, 'technologies', v)}
                fieldPath={`experiences.${i}.technologies`}
              />
              <div data-field-path={`experiences.${i}.description`}>
                <label className="block text-xs font-semibold text-dark/40 uppercase mb-1">Descrição (uma por linha)</label>
                <textarea
                  value={exp.description.join('\n')}
                  onChange={(e) => setExp(i, 'description', e.target.value.split('\n').filter(Boolean))}
                  placeholder="• Desenvolveu feature X..."
                  aria-invalid={getError(`experiences.${i}.description`) ? true : undefined}
                  className={`w-full border rounded-xl px-3 py-2 text-sm text-dark focus:outline-none resize-none h-24 transition-colors ${
                    getError(`experiences.${i}.description`)
                      ? 'border-danger/40 bg-danger/5 focus:border-danger focus:ring-2 focus:ring-danger/15'
                      : 'border-border focus:border-accent focus:ring-2 focus:ring-accent/20'
                  }`}
                />
                <FieldMessage error={getError(`experiences.${i}.description`)} />
              </div>
            </div>
          ))}
          {draft.experiences.length === 0 && (
            <p className="text-dark/40 text-sm text-center py-4">Nenhuma experiência adicionada.</p>
          )}
        </div>
      </Card>

      {/* Education */}
      <Card hoverable={false}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg text-dark">Formação Acadêmica</h3>
          <button onClick={addEdu} className="text-sm text-accent font-semibold hover:underline">+ Adicionar</button>
        </div>
        <div className="space-y-4">
          {draft.education.map((edu, i) => (
            <div
              key={i}
              className={`border rounded-xl p-4 space-y-3 ${hasErrorsInSection(`education.${i}`) ? 'border-danger/30 bg-danger/5' : 'border-border'}`}
            >
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-semibold text-dark/40 uppercase">Formação {i + 1}</span>
                <button onClick={() => removeEdu(i)} className="text-xs text-accent hover:underline">Remover</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FieldInput label="Instituição" value={edu.institution} onChange={(v) => setEdu(i, 'institution', v)} fieldPath={`education.${i}.institution`} error={getError(`education.${i}.institution`)} />
                <FieldInput label="Grau" value={edu.degree} onChange={(v) => setEdu(i, 'degree', v)} placeholder="Bacharelado, MBA..." fieldPath={`education.${i}.degree`} error={getError(`education.${i}.degree`)} />
                <FieldInput label="Área" value={edu.fieldOfStudy} onChange={(v) => setEdu(i, 'fieldOfStudy', v)} placeholder="Ciência da Computação" fieldPath={`education.${i}.fieldOfStudy`} error={getError(`education.${i}.fieldOfStudy`)} />
                <FieldInput label="Ano início" value={edu.startYear} onChange={(v) => setEdu(i, 'startYear', v)} placeholder="2016" inputMode="numeric" maxLength={4} fieldPath={`education.${i}.startYear`} error={getError(`education.${i}.startYear`)} />
                <FieldInput label="Ano fim" value={edu.endYear} onChange={(v) => setEdu(i, 'endYear', v)} placeholder="Deixe vazio se em curso" inputMode="numeric" maxLength={4} fieldPath={`education.${i}.endYear`} error={getError(`education.${i}.endYear`)} />
              </div>
            </div>
          ))}
          {draft.education.length === 0 && (
            <p className="text-dark/40 text-sm text-center py-4">Nenhuma formação adicionada.</p>
          )}
        </div>
      </Card>

      {/* Languages, Certifications */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card hoverable={false}>
          <h3 className="font-bold text-lg text-dark mb-3">Idiomas</h3>
          <LanguageInput value={draft.languages} onChange={(v) => setField('languages', v)} error={showValidationErrors ? getFirstErrorForPrefix(validationErrors, 'languages.') : undefined} fieldPath="languages" />
        </Card>
        <Card hoverable={false}>
          <h3 className="font-bold text-lg text-dark mb-3">Certificações</h3>
          <TagInput label="" value={draft.certifications} onChange={(v) => setField('certifications', v)} fieldPath="certifications" />
        </Card>
      </div>

      {/* Projects */}
      <Card hoverable={false}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg text-dark">Projetos</h3>
          <button onClick={addProject} className="text-sm text-accent font-semibold hover:underline">+ Adicionar</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {draft.projects.map((p, i) => (
            <div
              key={i}
              className={`border rounded-xl p-4 space-y-2 ${hasErrorsInSection(`projects.${i}`) ? 'border-danger/30 bg-danger/5' : 'border-border'}`}
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-dark/40 uppercase">Projeto {i + 1}</span>
                <button onClick={() => removeProject(i)} className="text-xs text-accent hover:underline">Remover</button>
              </div>
              <FieldInput label="Nome" value={p.name} onChange={(v) => setProject(i, 'name', v)} fieldPath={`projects.${i}.name`} error={getError(`projects.${i}.name`)} />
              <TagInput
                label="Tecnologias"
                value={p.technologies ?? []}
                onChange={(v) => setProject(i, 'technologies', v)}
                fieldPath={`projects.${i}.technologies`}
              />
              <div data-field-path={`projects.${i}.description`}>
                <label className="block text-xs font-semibold text-dark/40 uppercase mb-1">Descrição</label>
                <textarea
                  value={p.description}
                  onChange={(e) => setProject(i, 'description', e.target.value)}
                  aria-invalid={getError(`projects.${i}.description`) ? true : undefined}
                  className={`w-full border rounded-xl px-3 py-2 text-sm text-dark focus:outline-none resize-none h-20 transition-colors ${
                    getError(`projects.${i}.description`)
                      ? 'border-danger/40 bg-danger/5 focus:border-danger focus:ring-2 focus:ring-danger/15'
                      : 'border-border focus:border-accent focus:ring-2 focus:ring-accent/20'
                  }`}
                />
                <FieldMessage error={getError(`projects.${i}.description`)} />
              </div>
            </div>
          ))}
          {draft.projects.length === 0 && (
            <p className="text-dark/40 text-sm text-center py-4 col-span-2">Nenhum projeto adicionado.</p>
          )}
        </div>
      </Card>


    </div>
  );
}

function getFirstErrorForPrefix(errors: FieldErrorMap, prefix: string): string | undefined {
  const key = Object.keys(errors).find((item) => item.startsWith(prefix));
  return key ? errors[key] : undefined;
}

function focusFirstInvalidField(errors: FieldErrorMap) {
  if (typeof document === 'undefined') return;
  const firstPath = Object.keys(errors)[0];
  if (!firstPath) return;

  const fallbackPaths = [firstPath];
  const pathParts = firstPath.split('.');
  while (pathParts.length > 1) {
    pathParts.pop();
    fallbackPaths.push(pathParts.join('.'));
  }

  const container = fallbackPaths
    .map((path) => document.querySelector<HTMLElement>(`[data-field-path="${path}"]`))
    .find(Boolean);
  if (!container) return;

  container.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const focusable = container.querySelector<HTMLElement>('input, textarea, button, [tabindex]');
  focusable?.focus();
}
