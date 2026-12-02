'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/shared/Icon';
import { Button } from '@/components/shared/Button';
import { CvArea, CvProfile, CvProfileInput, CvProfileLang, CvSeniority } from '@/lib/types';
import { COLOR_THEMES, TEMPLATES } from '@/lib/cvBuilder';

const AREAS: CvArea[] = ['Tecnologia', 'Produto', 'Dados', 'Comercial', 'Design', 'Liderança', 'Outro'];
const SENIORITIES: CvSeniority[] = ['Estágio', 'Júnior', 'Pleno', 'Sênior', 'Especialista'];
const LANGS: { value: CvProfileLang; label: string }[] = [
  { value: 'PT_BR', label: 'Português' },
  { value: 'EN',    label: 'English' },
  { value: 'ES',    label: 'Español' },
];

const KEYWORD_SUGGESTIONS: Record<CvArea, string[]> = {
  Tecnologia: ['Java', 'Python', 'TypeScript', 'React', 'Node.js', 'AWS', 'Docker', 'Kubernetes', 'Spring Boot', 'PostgreSQL'],
  Produto:    ['Roadmap', 'OKRs', 'Discovery', 'Backlog', 'Métricas', 'SQL', 'A/B Test', 'Stakeholders', 'UX Research'],
  Dados:      ['Python', 'SQL', 'Spark', 'dbt', 'Airflow', 'Power BI', 'Machine Learning', 'Data Pipeline', 'BigQuery'],
  Comercial:  ['CRM', 'Salesforce', 'Forecast', 'Pipeline', 'SaaS', 'B2B', 'Upsell', 'Churn', 'NPS'],
  Design:     ['Figma', 'Design System', 'UX', 'UI', 'Prototipação', 'Acessibilidade', 'Pesquisa', 'Usabilidade'],
  Liderança:  ['Gestão de times', 'OKRs', 'Feedback', 'Mentoria', 'Estratégia', 'Recrutamento', 'P&L'],
  Outro:      [],
};

interface CvFocusModalProps {
  isOpen: boolean;
  /** undefined = criar novo | CvProfile = editar existente */
  editTarget?: CvProfile;
  /** Pré-preencher nome ao duplicar */
  duplicateName?: string;
  /** true = criando variação a partir do Currículo Base */
  fromBase?: boolean;
  onClose: () => void;
  onSave: (data: CvProfileInput) => Promise<void>;
}

const EMPTY: CvProfileInput = {
  name: '',
  targetRole: '',
  area: 'Tecnologia',
  seniority: 'Pleno',
  priorityKeywords: [],
  lang: 'PT_BR',
  templateId: null,
  colorId: null,
  resumeData: null,
};

export function CvFocusModal({ isOpen, editTarget, duplicateName, fromBase, onClose, onSave }: CvFocusModalProps) {
  const [form, setForm] = useState<CvProfileInput>(EMPTY);
  const [keywordInput, setKeywordInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Pré-preencher ao abrir
  useEffect(() => {
    if (!isOpen) return;
    if (editTarget) {
      setForm({
        name: editTarget.name,
        targetRole: editTarget.targetRole ?? '',
        area: editTarget.area ?? 'Tecnologia',
        seniority: editTarget.seniority ?? 'Pleno',
        priorityKeywords: [...(editTarget.priorityKeywords ?? [])],
        lang: editTarget.lang,
        templateId: editTarget.templateId,
        colorId: editTarget.colorId,
        resumeData: editTarget.resumeData,
      });
    } else if (duplicateName) {
      setForm({ ...EMPTY, name: duplicateName });
    } else {
      setForm(EMPTY);
    }
    setKeywordInput('');
    setError(null);
    setDirty(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  }, [isOpen, editTarget, duplicateName]);

  // Fechar com Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') handleClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, dirty]);

  function handleClose() {
    if (dirty) {
      if (!window.confirm('Descartar alterações?')) return;
    }
    onClose();
  }

  function set<K extends keyof CvProfileInput>(key: K, value: CvProfileInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  }

  function addKeyword(kw: string) {
    const trimmed = kw.trim();
    if (!trimmed) return;
    if (form.priorityKeywords.includes(trimmed)) return;
    if (form.priorityKeywords.length >= 10) return;
    set('priorityKeywords', [...form.priorityKeywords, trimmed]);
    setKeywordInput('');
  }

  function removeKeyword(kw: string) {
    set('priorityKeywords', form.priorityKeywords.filter((k) => k !== kw));
  }

  const isValid = form.name.trim() && form.targetRole?.trim() && form.area && form.seniority && form.lang;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  const suggestions = (KEYWORD_SUGGESTIONS[form.area ?? 'Outro'] ?? []).filter(
    (s: string) => !form.priorityKeywords.includes(s),
  );

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: 'rgba(36,22,75,0.40)', backdropFilter: 'blur(4px)', animation: 'backdropIn 0.2s ease both' }}
      onClick={(e) => { if (e.currentTarget === e.target) handleClose(); }}
    >
      <style>{`
        @keyframes backdropIn { from { opacity:0 } to { opacity:1 } }
        @keyframes modalIn { from { opacity:0; transform:translateY(16px) scale(0.98) } to { opacity:1; transform:translateY(0) scale(1) } }
      `}</style>

      <form
        onSubmit={handleSubmit}
        className="relative w-full bg-surface rounded-2xl shadow-2xl border border-border overflow-hidden"
        style={{ maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', animation: 'modalIn 0.22s cubic-bezier(0.16,1,0.3,1) both' }}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-surface border-b border-border px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              {editTarget ? 'Editar currículo' : fromBase ? 'Nova variação' : 'Novo currículo'}
            </p>
            <h2 className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
              {editTarget ? 'Editar foco do currículo' : 'Defina o foco desta variação'}
            </h2>
          </div>
          <button type="button" onClick={handleClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-dark hover:bg-surface-muted transition-colors">
            <Icon name="X" size={16} strokeWidth={2.2} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Banner: criando do Base */}
          {fromBase && (
            <div className="flex items-start gap-3 rounded-xl px-4 py-3 text-sm" style={{ background: 'var(--color-accent-subtle)', border: '1px solid rgba(107,79,255,0.18)' }}>
              <Icon name="Copy" size={15} strokeWidth={2} className="shrink-0 mt-0.5" style={{ color: 'var(--color-accent)' }} />
              <p style={{ color: 'var(--color-accent)' }}>
                O conteúdo do Currículo Base será copiado. Você só precisa definir o foco — depois edita o que quiser no editor.
              </p>
            </div>
          )}

          {/* Nome */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-dark">Nome do currículo <span className="text-danger">*</span></label>
            <input
              ref={inputRef}
              type="text"
              maxLength={60}
              placeholder='Ex: "Backend Java Sênior"'
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-surface text-sm text-dark placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition-all"
            />
            <p className="text-xs text-muted text-right">{form.name.length}/60</p>
          </div>

          {/* Cargo alvo */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-dark">Cargo alvo <span className="text-danger">*</span></label>
            <input
              type="text"
              placeholder='Ex: "Engenheiro Backend", "Product Manager"'
              value={form.targetRole ?? ''}
              onChange={(e) => set('targetRole', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-surface text-sm text-dark placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition-all"
            />
          </div>

          {/* Área */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-dark">Área <span className="text-danger">*</span></label>
            <div className="grid grid-cols-4 gap-2">
              {AREAS.map((area) => (
                <button
                  key={area}
                  type="button"
                  onClick={() => set('area', area)}
                  className={[
                    'px-2 py-2 rounded-xl text-xs font-semibold border transition-all text-center',
                    form.area === area
                      ? 'bg-accent text-white border-accent'
                      : 'bg-surface text-muted border-border hover:border-accent/40 hover:text-dark',
                  ].join(' ')}
                >
                  {area}
                </button>
              ))}
            </div>
          </div>

          {/* Senioridade */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-dark">Senioridade <span className="text-danger">*</span></label>
            <div className="flex flex-wrap gap-2">
              {SENIORITIES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set('seniority', s)}
                  className={[
                    'px-3.5 py-2 rounded-full text-sm font-semibold border transition-all',
                    form.seniority === s
                      ? 'bg-accent text-white border-accent'
                      : 'bg-surface text-muted border-border hover:border-accent/40 hover:text-dark',
                  ].join(' ')}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Idioma */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-dark">Idioma <span className="text-danger">*</span></label>
            <div className="flex gap-2">
              {LANGS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => set('lang', value)}
                  className={[
                    'px-4 py-2 rounded-full text-sm font-semibold border transition-all',
                    form.lang === value
                      ? 'bg-accent text-white border-accent'
                      : 'bg-surface text-muted border-border hover:border-accent/40 hover:text-dark',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Keywords */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-dark">
              Keywords prioritárias
              <span className="ml-1.5 text-xs font-normal text-muted">(máx. 10)</span>
            </label>

            {/* Tags selecionadas */}
            {form.priorityKeywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {form.priorityKeywords.map((kw) => (
                  <span key={kw} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent/10 text-accent text-xs font-semibold">
                    {kw}
                    <button type="button" onClick={() => removeKeyword(kw)} className="hover:text-accent/60 transition-colors">
                      <Icon name="X" size={10} strokeWidth={3} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Input */}
            {form.priorityKeywords.length < 10 && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); addKeyword(keywordInput); }
                    if (e.key === ',') { e.preventDefault(); addKeyword(keywordInput); }
                  }}
                  placeholder="Digite e pressione Enter"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-border bg-surface text-sm text-dark placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition-all"
                />
                <button
                  type="button"
                  onClick={() => addKeyword(keywordInput)}
                  className="px-3 py-2 rounded-xl border border-border text-muted hover:text-dark hover:bg-surface-muted transition-colors"
                >
                  <Icon name="Plus" size={16} strokeWidth={2.5} />
                </button>
              </div>
            )}

            {/* Sugestões */}
            {suggestions.length > 0 && form.priorityKeywords.length < 10 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="text-xs text-muted self-center">Sugestões:</span>
                {suggestions.slice(0, 6).map((s: string) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => addKeyword(s)}
                    className="text-xs px-2.5 py-1 rounded-full bg-surface-muted text-muted border border-border hover:border-accent/40 hover:text-accent transition-colors"
                  >
                    + {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Template (opcional) */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-dark">
              Template
              <span className="ml-1.5 text-xs font-normal text-muted">(opcional)</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => set('templateId', form.templateId === t.id ? null : t.id)}
                  className={[
                    'px-2 py-2 rounded-xl text-xs font-semibold border transition-all text-center',
                    form.templateId === t.id
                      ? 'bg-accent text-white border-accent'
                      : 'bg-surface text-muted border-border hover:border-accent/40 hover:text-dark',
                  ].join(' ')}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Cor (opcional) */}
          {form.templateId && form.templateId !== 'tech' && (
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-dark">
                Cor
                <span className="ml-1.5 text-xs font-normal text-muted">(opcional)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {COLOR_THEMES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => set('colorId', form.colorId === c.id ? null : c.id)}
                    title={c.name}
                    className={[
                      'w-8 h-8 rounded-full border-2 transition-all',
                      form.colorId === c.id ? 'border-dark scale-110 shadow-md' : 'border-transparent hover:scale-105',
                    ].join(' ')}
                    style={{ background: c.accent }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <p className="text-sm text-danger bg-danger/8 border border-danger/20 rounded-xl px-4 py-3">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-surface border-t border-border px-6 py-4 flex gap-3">
          <Button type="button" variant="secondary" size="md" className="flex-1" onClick={handleClose} disabled={saving}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            className="flex-1"
            disabled={!isValid || saving}
            isLoading={saving}
          >
            {editTarget ? 'Salvar alterações' : fromBase ? 'Criar variação' : 'Criar currículo'}
          </Button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
