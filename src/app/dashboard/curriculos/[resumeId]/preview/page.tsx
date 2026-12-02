'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { getResume, getMyProfile, updateResume } from '@/lib/api';
import { Resume, ResumeVariant, UserProfile } from '@/lib/types';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { CvPreviewEditable } from '@/components/cv/CvPreviewEditable';
import { Icon } from '@/components/shared/Icon';
import {
  TemplateId,
  ColorTheme,
  SectionVisibility,
  DEFAULT_SECTIONS,
  COLOR_THEMES,
  generateCvHtml,
  type CvLang,
} from '@/lib/cvBuilder';
import {
  autoGroupSkills,
  loadSkillGroups,
  saveSkillGroups,
  type SkillGroup,
  groupSkillsForDisplay,
} from '@/lib/skill-grouping';

const A4_W = 794;
const A4_H = 1123;

const SECTION_LABELS: { key: keyof SectionVisibility; label: string }[] = [
  { key: 'summary',        label: 'Resumo' },
  { key: 'skills',         label: 'Competências' },
  { key: 'experience',     label: 'Experiências' },
  { key: 'education',      label: 'Formação' },
  { key: 'projects',       label: 'Projetos' },
  { key: 'certifications', label: 'Certificações' },
  { key: 'languages',      label: 'Idiomas' },
];

function buildPersonalInfo(profile: UserProfile | null) {
  return {
    name: profile?.name ?? '',
    email: profile?.email ?? '',
    phone: profile?.phone ?? '',
    location: [profile?.city, profile?.state].filter(Boolean).join(', '),
    linkedin: profile?.linkedin ?? '',
    github: profile?.github ?? '',
  };
}

function buildResumeVariant(resume: Resume, profile: UserProfile | null): ResumeVariant {
  return {
    id: resume.id,
    matchId: '',
    personalInfo: buildPersonalInfo(profile),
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

const TEMPLATE_PILLS: { id: TemplateId; label: string }[] = [
  { id: 'ats',       label: 'ATS' },
  { id: 'classic',   label: 'Clássico' },
  { id: 'modern',    label: 'Modern' },
  { id: 'minimal',   label: 'Minimal' },
  { id: 'tech',      label: 'Tech' },
  { id: 'executive', label: 'Executivo' },
  { id: 'europass',  label: 'Europass' },
];

function ControlsPanel({
  template, onTemplate, color, onColor, sections, onToggleSection,
}: {
  template: TemplateId;
  onTemplate: (t: TemplateId) => void;
  color: ColorTheme;
  onColor: (c: ColorTheme) => void;
  sections: SectionVisibility;
  onToggleSection: (key: keyof SectionVisibility) => void;
}) {
  return (
    <>
      {/* Template */}
      <div className="px-3 pt-4 pb-3">
        <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">Template</p>
        <div className="flex flex-wrap gap-1.5">
          {TEMPLATE_PILLS.map((t) => {
            const active = template === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => onTemplate(t.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors duration-150 ${
                  active
                    ? 'bg-accent text-white'
                    : 'bg-surface-muted text-muted hover:text-dark'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cor */}
      <div className="px-3 py-2.5">
        <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2.5">Cor</p>
        <div className="bg-surface-muted rounded-xl px-3 py-2.5 flex items-center justify-between">
          {COLOR_THEMES.map((c) => {
            const active = color.id === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onColor(c)}
                aria-label={`Cor ${c.name}`}
                aria-pressed={active}
                title={c.name}
                className="w-6 h-6 rounded-full transition-all duration-150 shrink-0"
                style={{
                  background: c.accent,
                  opacity: active ? 1 : 0.55,
                  transform: active ? 'scale(1.18)' : 'scale(1)',
                  boxShadow: active ? `0 0 0 2px white, 0 0 0 3.5px ${c.accent}` : 'none',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Seções */}
      <div className="px-3 py-2.5">
        <p className="text-xs font-bold text-dark/60 uppercase tracking-wider mb-2">Seções</p>
        <div className="grid grid-cols-2 gap-1.5">
          {SECTION_LABELS.map(({ key, label }) => {
            const active = sections[key];
            return (
              <button
                key={key}
                type="button"
                role="switch"
                aria-checked={active}
                onClick={() => onToggleSection(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-center transition-colors duration-150 ${
                  active ? 'bg-accent text-white' : 'bg-surface-muted text-muted hover:text-dark'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default function CvPreviewPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const resumeId = params.resumeId as string;
  const langParam = searchParams.get('lang');
  const lang: CvLang = (langParam === 'EN' || langParam === 'ES') ? langParam : 'PT_BR';

  const [resume, setResume] = useState<Resume | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [template, setTemplate] = useState<TemplateId>('ats');
  const [color, setColor] = useState<ColorTheme>(COLOR_THEMES[0]);
  const [sections, setSections] = useState<SectionVisibility>(DEFAULT_SECTIONS);
  const [skillGroups, setSkillGroups] = useState<SkillGroup[]>([]);
  const [mobileControls, setMobileControls] = useState(false);
  const [pageReady, setPageReady] = useState(false);

  const toggleSection = (key: keyof SectionVisibility) =>
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cvScrollRef = useRef<HTMLDivElement>(null);
  const [cvNaturalH, setCvNaturalH] = useState(A4_H);
  const cvRoRef = useRef<ResizeObserver | null>(null);
  const cvCallbackRef = (el: HTMLDivElement | null) => {
    if (cvRoRef.current) { cvRoRef.current.disconnect(); cvRoRef.current = null; }
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setCvNaturalH(Math.max(A4_H, entry.contentRect.height));
    });
    ro.observe(el);
    cvRoRef.current = ro;
  };

  // Scale to fit available width — recomputes on resize / orientation change
  const [scale, setScale] = useState(0.7);
  useEffect(() => {
    const container = cvScrollRef.current;
    if (!container) return;
    const recompute = () => {
      const available = container.clientWidth - 48;
      if (available > 0) setScale(Math.min(1, available / A4_W));
    };
    recompute();
    const ro = new ResizeObserver(recompute);
    ro.observe(container);
    window.addEventListener('orientationchange', recompute);
    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', recompute);
    };
  }, [loading]);

  // Fade-in do documento após o primeiro layout (evita flash durante o cálculo de escala)
  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => setPageReady(true), 30);
    return () => clearTimeout(t);
  }, [loading]);

  useEffect(() => {
    Promise.all([
      getResume(resumeId),
      getMyProfile().catch(() => null),
    ]).then(([r, p]) => {
      setResume(r);
      setUserProfile(p);

      const savedTemplate = (r.templateId as TemplateId | null) ?? 'ats';
      setTemplate(savedTemplate);

      // Color from localStorage
      const colorKey = `cvstriker:preview-color:${resumeId}`;
      const savedColorId = typeof window !== 'undefined' ? localStorage.getItem(colorKey) : null;
      const resolved = COLOR_THEMES.find((c) => c.id === savedColorId) ?? COLOR_THEMES[0];
      setColor(resolved);

      // Skill groups: backend → localStorage → auto
      const fromServer = r.skillGroups && r.skillGroups.length > 0 ? r.skillGroups : null;
      const fromLocal = loadSkillGroups(resumeId);
      const groups = fromServer ?? fromLocal ?? autoGroupSkills([...(r.skills?.technical ?? []), ...(r.skills?.soft ?? [])]);
      setSkillGroups(groups);
    }).catch((err) => {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar o currículo.');
    }).finally(() => setLoading(false));
  }, [resumeId]);

  // Persist template change (debounced)
  useEffect(() => {
    if (!resume) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      updateResume(resumeId, { templateId: template }).catch(() => {});
    }, 400);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template]);

  // Persist color change to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(`cvstriker:preview-color:${resumeId}`, color.id);
    }
  }, [color, resumeId]);

  // Persist skill groups to localStorage
  useEffect(() => {
    if (skillGroups.length > 0) saveSkillGroups(resumeId, skillGroups);
  }, [skillGroups, resumeId]);

  const resumeVariant = useMemo(
    () => (resume ? buildResumeVariant(resume, userProfile) : null),
    [resume, userProfile],
  );

  const displayGroups = useMemo(
    () => skillGroups.length > 0
      ? skillGroups.map((g) => ({ name: g.name, skills: g.skills }))
      : (resume ? groupSkillsForDisplay([...(resume.skills?.technical ?? []), ...(resume.skills?.soft ?? [])]) : []),
    [skillGroups, resume],
  );

  const html = useMemo(
    () => resumeVariant ? generateCvHtml(resumeVariant, template, color, sections, displayGroups, lang) : '',
    [resumeVariant, template, color, sections, displayGroups, lang],
  );

  const handleDownload = () => {
    const win = window.open('', '_blank');
    if (!win) { alert('Popup bloqueado. Permita popups e tente novamente.'); return; }
    win.document.write(html);
    win.document.close();
    try { localStorage.setItem('cvstriker:milestone:cv_downloaded', 'true'); } catch {}
  };

  const scaledW = A4_W * scale;
  const scaledH = cvNaturalH * scale;
  const pageCount = Math.max(1, Math.ceil((cvNaturalH - 4) / A4_H));

  if (loading) return <LoadingSpinner message="Carregando currículo..." />;
  if (error) return (
    <div className="p-6">
      <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold">{error}</div>
    </div>
  );
  if (!resumeVariant) return null;

  return (
    <div className="fixed inset-0 top-16 md:top-0 md:left-64 flex" style={{ zIndex: 20 }}>

      {/* ── Sidebar ── */}
      <aside className="hidden md:flex flex-col w-72 shrink-0 border-r border-border bg-surface overflow-hidden">

        {/* Header */}
        <div className="shrink-0 border-b border-border px-4 py-3 flex items-center justify-between gap-2">
          <Link
            href={`/dashboard/curriculos/${resumeId}`}
            className="flex items-center gap-1.5 text-sm font-medium text-muted hover:text-dark transition-colors"
          >
            <Icon name="ArrowLeft" size={16} strokeWidth={2.2} />
            Editar conteúdo
          </Link>
          <span className="text-xs font-bold text-dark/40 uppercase tracking-wider">Visualizar</span>
        </div>

        {/* Controls */}
        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none">

          <ControlsPanel
            template={template}
            onTemplate={setTemplate}
            color={color}
            onColor={setColor}
            sections={sections}
            onToggleSection={toggleSection}
          />

        </div>

        {/* Fixed bottom — download */}
        <div className="shrink-0 border-t border-border p-3">
          <button
            onClick={handleDownload}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-white text-sm font-bold transition-all hover:opacity-90 hover:-translate-y-px"
            style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)', boxShadow: '0 2px 10px rgba(107,79,255,0.3)' }}
          >
            <Icon name="FileDown" size={15} strokeWidth={2.5} />
            Baixar PDF
          </button>
        </div>
      </aside>

      {/* ── Preview area ── */}
      <main
        className="relative flex-1 min-h-0 flex flex-col"
        style={{
          background: 'var(--color-bg)',
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(107,79,255,0.12) 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      >
        {/* Mobile header */}
        <div className="md:hidden shrink-0 bg-surface border-b border-border flex items-center justify-between px-4 h-12">
          <Link href={`/dashboard/curriculos/${resumeId}`} className="flex items-center gap-1.5 text-sm font-medium text-muted hover:text-dark transition-colors">
            <Icon name="ArrowLeft" size={16} strokeWidth={2.2} />
            Editar
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileControls(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-dark text-xs font-bold"
            >
              <Icon name="Layers" size={13} strokeWidth={2.5} />
              Personalizar
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-xs font-bold"
              style={{ background: 'var(--color-accent)' }}
            >
              <Icon name="FileDown" size={13} strokeWidth={2.5} />
              PDF
            </button>
          </div>
        </div>

        <div
          ref={cvScrollRef}
          className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-none"
        >
          <div
            style={{
              width: `max(${scaledW + 48}px, 100%)`,
              minHeight: `max(calc(100% + 1px), ${scaledH + 96}px)`,
              padding: '24px 24px 64px',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-start',
            }}
          >
            <div style={{
              width: scaledW, height: scaledH, flexShrink: 0, borderRadius: 4,
              boxShadow: '0 8px 40px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.08)',
              position: 'relative', overflow: 'hidden',
              opacity: pageReady ? 1 : 0,
              transition: 'opacity 320ms ease',
            }}>
              <div
                ref={cvCallbackRef}
                style={{ width: A4_W, minHeight: A4_H, transform: `scale(${scale})`, transformOrigin: 'top left', background: '#fff', overflow: 'visible' }}
              >
                <CvPreviewEditable
                  resume={resumeVariant}
                  template={template}
                  color={color}
                  sections={sections}
                  lang={lang}
                  skillGroups={displayGroups}
                  onChange={() => {}}
                  editMode={false}
                />
              </div>

              {/* Guias de quebra de página A4 */}
              {Array.from({ length: pageCount - 1 }).map((_, i) => (
                <div
                  key={i}
                  aria-hidden
                  style={{
                    position: 'absolute', left: 0, right: 0,
                    top: (i + 1) * A4_H * scale,
                    borderTop: '1px dashed rgba(107,79,255,0.45)',
                    pointerEvents: 'none',
                  }}
                >
                  <span style={{
                    position: 'absolute', right: 6, top: 4,
                    fontSize: 9, fontWeight: 700, color: '#6b4fff',
                    background: 'rgba(255,255,255,0.9)', borderRadius: 4,
                    padding: '1px 5px', lineHeight: 1.3,
                  }}>
                    Página {i + 2}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Contador de páginas */}
        <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 rounded-full bg-white/90 border border-border px-3 py-1.5 shadow-sm pointer-events-none">
          <Icon name="FileText" size={13} strokeWidth={2.4} className="text-accent" />
          <span className="text-xs font-bold text-dark">{pageCount} {pageCount === 1 ? 'página' : 'páginas'}</span>
        </div>
      </main>

      {/* ── Mobile controls drawer ── */}
      {mobileControls && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label="Personalizar currículo">
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => setMobileControls(false)}
            className="absolute inset-0 bg-black/40"
          />
          <div className="relative bg-surface rounded-t-2xl border-t border-border max-h-[80vh] overflow-y-auto scrollbar-none">
            <div className="sticky top-0 z-10 bg-surface flex items-center justify-between px-4 py-3 border-b border-border">
              <span className="text-sm font-bold text-dark">Personalizar</span>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setMobileControls(false)}
                className="p-1 rounded-lg text-muted hover:text-dark hover:bg-surface-muted transition-colors"
              >
                <Icon name="X" size={18} strokeWidth={2.4} />
              </button>
            </div>
            <ControlsPanel
              template={template}
              onTemplate={setTemplate}
              color={color}
              onColor={setColor}
              sections={sections}
              onToggleSection={toggleSection}
            />
            <div className="px-3 pt-2" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
              <button
                onClick={() => { setMobileControls(false); handleDownload(); }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-white text-sm font-bold"
                style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)', boxShadow: '0 2px 10px rgba(107,79,255,0.3)' }}
              >
                <Icon name="FileDown" size={15} strokeWidth={2.5} />
                Baixar PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
