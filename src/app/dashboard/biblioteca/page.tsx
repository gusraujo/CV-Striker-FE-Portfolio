'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/shared/Icon';
import { Button } from '@/components/shared/Button';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { UpgradeModal } from '@/components/shared/UpgradeModal';
import { Modal } from '@/components/shared/Modal';
import { CvProfileCard } from '@/components/biblioteca/CvProfileCard';
import { CvFocusModal } from '@/components/biblioteca/CvFocusModal';
import { CvTranslateModal } from '@/components/biblioteca/CvTranslateModal';
import {
  createCvProfile,
  updateCvProfile,
  duplicateCvProfile,
  archiveCvProfile,
  setPrimaryCvProfile,
  retranslateCvProfile,
  createResume,
  deleteResume,
  importCvBaseFromPdf,
  linkResumeToProfile,
  getSubscriptionUsage,
  getCvProfilesOrThrow,
} from '@/lib/api';
import { track } from '@/lib/analytics';
import { CvArea, CvProfile, CvProfileInput, CvSeniority } from '@/lib/types';
import type { SubscriptionUsage } from '@/lib/api';
import { useRotatingMessage } from '@/hooks/useRotatingMessage';

const AREAS: CvArea[] = ['Tecnologia', 'Produto', 'Dados', 'Comercial', 'Design', 'Liderança', 'Outro'];
const SENIORITIES: CvSeniority[] = ['Estágio', 'Júnior', 'Pleno', 'Sênior', 'Especialista'];
const LANGS = [{ value: 'PT_BR', label: 'PT' }, { value: 'EN', label: 'EN' }, { value: 'ES', label: 'ES' }];

// ── Skeleton ─────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="bg-surface border border-border rounded-2xl p-5 space-y-4 animate-pulse">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl bg-surface-muted shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-surface-muted rounded-lg w-3/4" />
          <div className="h-3 bg-surface-muted rounded-lg w-1/2" />
        </div>
      </div>
      <div className="flex gap-2">
        <div className="h-6 w-14 bg-surface-muted rounded-full" />
        <div className="h-6 w-20 bg-surface-muted rounded-full" />
        <div className="h-6 w-12 bg-surface-muted rounded-full" />
      </div>
      <div className="h-3 bg-surface-muted rounded-lg w-1/3" />
      <div className="h-9 bg-surface-muted rounded-xl" />
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────────────

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-up">
      <div
        className="w-20 h-20 rounded-3xl flex items-center justify-center mb-6"
        style={{ background: 'linear-gradient(135deg, var(--color-accent)/15, var(--color-accent)/5)', border: '1px dashed var(--color-accent)/30' }}
      >
        <Icon name="BookOpen" size={34} strokeWidth={1.3} className="text-accent/60" />
      </div>
      <h2 className="text-xl font-bold text-dark mb-2" style={{ fontFamily: 'var(--font-family-display)' }}>
        Sua biblioteca está vazia
      </h2>
      <p className="text-sm text-muted max-w-sm mb-6 leading-relaxed">
        Organize seus currículos por objetivo profissional. A IA vai escolher o melhor para cada vaga antes da análise.
      </p>
      <Button variant="primary" size="md" onClick={onNew}>
        Criar primeiro currículo
      </Button>
      <div className="mt-8 grid grid-cols-3 gap-3 text-left max-w-sm">
        {[
          { icon: 'Layers', title: 'Múltiplos perfis', desc: 'Backend, Produto, Liderança...' },
          { icon: 'Sparkles', title: 'IA escolhe o melhor', desc: 'Para cada vaga que você analisar' },
          { icon: 'TrendingUp', title: 'Histórico por CV', desc: 'Veja qual currículo performa mais' },
        ].map((item) => (
          <div key={item.title} className="bg-surface border border-border rounded-2xl p-3 space-y-1">
            <Icon name={item.icon as 'Layers'} size={18} strokeWidth={1.8} className="text-accent" />
            <p className="text-xs font-bold text-dark">{item.title}</p>
            <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Picker modal: PDF, Copiar do Base ou Do Zero ─────────────────────

interface NovoCvModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPickManual: () => void;
  onPickFromBase: () => void;
  onPickTranslate: () => void;
  onUpgrade: () => void;
  onCreatedFromPdf: (resumeId: string) => void;
  onError: (msg: string) => void;
  isPro: boolean;
  cvBase: CvProfile | null;
}

function NovoCvModal({ isOpen, onClose, onPickManual, onPickFromBase, onPickTranslate, onUpgrade, onCreatedFromPdf, onError, isPro, cvBase }: NovoCvModalProps) {
  const [step, setStep] = useState<'pick' | 'pdf'>('pick');
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const { message, visible } = useRotatingMessage(loading);

  useEffect(() => {
    if (!isOpen) { setTimeout(() => { setStep('pick'); setError(null); setLoading(false); }, 300); return; }
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape' && !loading) onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [isOpen, loading, onClose]);

  const handleFile = async (file: File) => {
    if (file.type !== 'application/pdf') { setError('Envie um arquivo PDF.'); return; }
    setLoading(true);
    setError(null);
    try {
      const { resumeId } = await importCvBaseFromPdf(file, cvBase ? { baseProfileId: cvBase.id } : undefined);
      onCreatedFromPdf(resumeId);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível importar o PDF.';
      setError(msg);
      onError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(36,22,75,0.35)', animation: 'backdropIn 0.2s ease both' }}
      onClick={(e) => { if (e.target === backdropRef.current && !loading) onClose(); }}
    >
      <style>{`
        @keyframes backdropIn { from{opacity:0} to{opacity:1} }
        @keyframes modalIn { from{opacity:0;transform:translateY(10px) scale(0.98)} to{opacity:1;transform:translateY(0) scale(1)} }
        @keyframes stepIn { from{opacity:0;transform:translateX(8px)} to{opacity:1;transform:translateX(0)} }
      `}</style>

      <div
        className="relative w-full bg-surface rounded-2xl shadow-xl border overflow-hidden"
        style={{ maxWidth: 460, borderColor: 'var(--color-border)', animation: 'modalIn 0.22s cubic-bezier(0.16,1,0.3,1) both' }}
      >
        {!loading && (
          <button
            onClick={step === 'pdf' ? () => setStep('pick') : onClose}
            className="absolute top-4 left-4 z-10 flex items-center gap-1.5 text-xs font-medium text-muted hover:text-dark transition-colors"
          >
            {step === 'pdf' ? (
              <><Icon name="ArrowLeft" size={13} strokeWidth={2} /> Voltar</>
            ) : (
              <Icon name="X" size={15} strokeWidth={2.2} />
            )}
          </button>
        )}

        {/* ── STEP: Escolha ── */}
        {step === 'pick' && (
          <div className="p-7 pt-12" style={{ animation: 'stepIn 0.18s ease both' }}>
            <p className="text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: 'var(--color-accent)' }}>
              {cvBase ? 'Nova variação' : 'Novo currículo'}
            </p>
            <h2 className="text-xl font-bold mb-1 text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
              Como quer começar?
            </h2>
            <p className="text-sm text-muted mb-6">
              {cvBase
                ? 'Crie uma variação com foco diferente para candidaturas específicas.'
                : 'Você vai poder editar, adicionar seções e escolher um template antes de exportar.'}
            </p>

            <div className="flex flex-col gap-2.5">
              {/* Opção: Copiar do Base (só aparece quando já existe um Base) */}
              {cvBase && (
                <button
                  onClick={() => { onClose(); onPickFromBase(); }}
                  className="group flex items-center gap-4 w-full text-left rounded-2xl border-2 px-4 py-4 transition-all hover:border-accent hover:bg-accent/5"
                  style={{ borderColor: 'var(--color-accent)', background: 'var(--color-accent-subtle)' }}
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform"
                    style={{ background: 'var(--color-accent)/15' }}>
                    <Icon name="Copy" size={20} strokeWidth={1.8} style={{ color: 'var(--color-accent)' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-dark text-sm">Copiar do Currículo Base</p>
                      <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full" style={{ background: 'var(--color-accent)', color: '#fff' }}>Recomendado</span>
                    </div>
                    <p className="text-xs text-muted mt-0.5">Parte do &quot;{cvBase.name}&quot; — só muda o foco e as prioridades</p>
                  </div>
                  <Icon name="ChevronRight" size={16} strokeWidth={2} className="text-muted shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              )}

              {/* Opção: Importar PDF */}
              <button
                onClick={() => setStep('pdf')}
                className="group flex items-center gap-4 w-full text-left rounded-2xl border-2 px-4 py-4 transition-all hover:border-accent hover:bg-accent/5"
                style={{ borderColor: 'var(--color-border)' }}
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform"
                  style={{ background: 'var(--color-accent-subtle)' }}>
                  <Icon name="Upload" size={20} strokeWidth={1.8} style={{ color: 'var(--color-accent)' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-dark text-sm">Importar PDF</p>
                  <p className="text-xs text-muted mt-0.5">
                    {cvBase ? 'Cria uma nova variação a partir de outro PDF' : 'Extraímos os dados automaticamente — você revisa e ajusta'}
                  </p>
                </div>
                <Icon name="ChevronRight" size={16} strokeWidth={2} className="text-muted shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              {/* Opção: Criar do zero */}
              <button
                onClick={() => { onClose(); onPickManual(); }}
                className="group flex items-center gap-4 w-full text-left rounded-2xl border-2 px-4 py-4 transition-all hover:border-accent hover:bg-accent/5"
                style={{ borderColor: 'var(--color-border)' }}
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform"
                  style={{ background: 'var(--color-surface-muted)' }}>
                  <Icon name="PenLine" size={20} strokeWidth={1.8} className="text-dark" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-dark text-sm">{cvBase ? 'Criar do zero' : 'Criar manualmente'}</p>
                  <p className="text-xs text-muted mt-0.5">Define o foco e preenche o conteúdo no editor</p>
                </div>
                <Icon name="ChevronRight" size={16} strokeWidth={2} className="text-muted shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              {/* Opção: Traduzir para outro idioma (só quando Base existe) */}
              {cvBase && (
                <button
                  onClick={() => { onClose(); if (isPro) { onPickTranslate(); } else { onUpgrade(); } }}
                  className="group flex items-center gap-4 w-full text-left rounded-2xl border-2 px-4 py-4 transition-all hover:border-accent hover:bg-accent/5"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform"
                    style={{ background: 'var(--color-surface-muted)' }}>
                    <Icon name="Globe" size={20} strokeWidth={1.8} className="text-dark" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-dark text-sm">Traduzir para outro idioma</p>
                      {!isPro && (
                        <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-warning/15 text-warning border border-warning/20">PRO</span>
                      )}
                    </div>
                    <p className="text-xs text-muted mt-0.5">IA traduz o Base para inglês ou espanhol</p>
                  </div>
                  <Icon name="ChevronRight" size={16} strokeWidth={2} className="text-muted shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ── STEP: PDF upload ── */}
        {step === 'pdf' && (
          <div className="p-7 pt-12" style={{ animation: 'stepIn 0.18s ease both' }}>
            <h2 className="text-xl font-bold mb-1 text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
              Importar PDF
            </h2>
            <p className="text-sm text-muted mb-5">Extraímos os dados automaticamente para você revisar e ajustar no editor.</p>

            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
              onClick={() => !loading && fileInputRef.current?.click()}
              className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 cursor-pointer transition-all"
              style={{
                padding: '40px 16px',
                borderColor: dragging ? 'var(--color-accent)' : 'var(--color-border)',
                background: dragging ? 'var(--color-accent-subtle)' : 'var(--color-bg)',
              }}
            >
              {loading ? (
                <>
                  <span className="block w-7 h-7 border-2 rounded-full animate-spin"
                    style={{ borderColor: 'rgba(107,79,255,0.2)', borderTopColor: 'var(--color-accent)' }} />
                  <p className="text-sm font-medium transition-opacity duration-300 text-center"
                    style={{ color: 'var(--color-muted)', opacity: visible ? 1 : 0 }}>
                    {message}
                  </p>
                </>
              ) : (
                <>
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                    style={{ background: dragging ? 'var(--color-accent-subtle)' : 'var(--color-surface-muted)' }}>
                    <Icon name={dragging ? 'FolderOpen' : 'FileText'} size={24} strokeWidth={1.5}
                      style={{ color: dragging ? 'var(--color-accent)' : 'var(--color-muted)' }} />
                  </div>
                  <p className="text-sm font-semibold text-dark">{dragging ? 'Solte para enviar' : 'Arraste seu PDF aqui'}</p>
                  <p className="text-xs text-muted">ou clique para selecionar · máx. 10 MB</p>
                </>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl px-4 py-3 text-sm"
                style={{ background: 'rgba(217,75,99,0.07)', color: 'var(--color-danger)', border: '1px solid rgba(217,75,99,0.18)' }}>
                <Icon name="AlertCircle" size={14} strokeWidth={2} className="shrink-0 mt-0.5" />
                {error}
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

// ── Page ──────────────────────────────────────────────────────────────

type ModalMode = 'create' | 'create-from-base' | 'edit' | 'duplicate' | 'translate' | null;

export default function BibliotecaPage() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<CvProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Filtros
  const [areaFilter, setAreaFilter] = useState<CvArea | 'all'>('all');
  const [seniorityFilter, setSeniorityFilter] = useState<CvSeniority | 'all'>('all');
  const [langFilter, setLangFilter] = useState<string>('all');

  // Modais
  const [showPicker, setShowPicker] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [modalTarget, setModalTarget] = useState<CvProfile | undefined>(undefined);
  const [duplicateName, setDuplicateName] = useState<string | undefined>(undefined);
  const [showPlanGate, setShowPlanGate] = useState(false);

  // Limites e tier do plano
  const [planLimit, setPlanLimit] = useState<number>(5);
  const [usageData, setUsageData] = useState<SubscriptionUsage | null>(null);
  const [retranslateTarget, setRetranslateTarget] = useState<CvProfile | null>(null);
  const [retranslating, setRetranslating] = useState(false);
  useEffect(() => {
    getSubscriptionUsage()
      .then((u) => {
        setUsageData(u);
        setPlanLimit(u.unlimited ? Infinity : 1 + u.variantsLimit);
      })
      .catch(() => { /* mantém valor padrão */ });
  }, []);

  const isPro = usageData ? (usageData.tier !== 'free' || usageData.unlimited) : true;

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchProfiles = () => {
    setLoading(true);
    setError(null);
    getCvProfilesOrThrow()
      .then((data) => {
        setProfiles(data);
        try { track('cv_library_opened', { cv_count: data.length, plan: null }); } catch {}
      })
      .catch((err) => {
        setProfiles([]);
        setError(err instanceof Error ? err.message : 'Não foi possível carregar seus currículos.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchProfiles(); }, []);

  const filtered = profiles.filter((p) => {
    if (areaFilter !== 'all' && p.area !== areaFilter) return false;
    if (seniorityFilter !== 'all' && p.seniority !== seniorityFilter) return false;
    if (langFilter !== 'all' && p.lang !== langFilter) return false;
    return true;
  });
  const hasFilters = areaFilter !== 'all' || seniorityFilter !== 'all' || langFilter !== 'all';

  const cvBase = profiles.find((p) => p.profileType === 'BASE') ?? null;

  function openCreate() {
    if (profiles.length >= planLimit) { setShowPlanGate(true); return; }
    setShowPicker(true);
  }

  function openEdit(profile: CvProfile) { setModalTarget(profile); setModalMode('edit'); }

  // Chamado quando PDF é importado com sucesso — navega direto para o editor
  function handleCreatedFromPdf(resumeId: string) {
    try { track('cv_profile_created', { source: 'pdf' }); } catch {}
    router.push(`/dashboard/curriculos/${resumeId}`);
  }

  // Chamado pelo CvFocusModal após o usuário preencher o foco (criação manual)
  async function handleSave(data: CvProfileInput) {
    if (modalMode === 'edit' && modalTarget) {
      const updated = await updateCvProfile(modalTarget.id, data);
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast('success', 'Currículo atualizado.');
      return;
    }

    // Criar VARIANT copiando o conteúdo do Base
    if (modalMode === 'create-from-base' && cvBase) {
      const copy = await duplicateCvProfile(cvBase.id);
      let updated: CvProfile;
      try {
        updated = await updateCvProfile(copy.id, {
          name: data.name,
          targetRole: data.targetRole,
          area: data.area,
          seniority: data.seniority,
          lang: data.lang,
          priorityKeywords: data.priorityKeywords,
          templateId: data.templateId,
          colorId: data.colorId,
          profileType: 'VARIANT',
          baseProfileId: cvBase.id,
        });
      } catch (err) {
        archiveCvProfile(copy.id).catch(() => {});
        throw err;
      }
      setProfiles((prev) => [...prev, updated]);
      try { track('cv_profile_created', { area: data.area, seniority: data.seniority, lang: data.lang, source: 'from_base' }); } catch {}
      const resumeId = updated.sourceResumeId ?? copy.sourceResumeId;
      if (resumeId) {
        router.push(`/dashboard/curriculos/${resumeId}`);
      } else {
        try {
          const linked = await linkResumeToProfile(updated.id);
          router.push(`/dashboard/curriculos/${linked}`);
        } catch {
          showToast('success', 'Variação criada a partir do Base.');
        }
      }
      return;
    }

    // Criação manual do zero — BASE (primeiro CV) ou VARIANT vazio (se Base já existe)
    const resume = await createResume({
      name: data.name,
      templateId: data.templateId ?? 'ats',
      summary: '',
      skills: { technical: [], soft: [] },
      experiences: [],
      education: [],
      certifications: [],
      languages: [],
      projects: [],
    });

    const variantFields = cvBase
      ? { profileType: 'VARIANT' as const, baseProfileId: cvBase.id }
      : {};

    let created: CvProfile;
    try {
      created = await createCvProfile({ ...data, ...variantFields, sourceResumeId: resume.id });
    } catch (err) {
      await deleteResume(resume.id).catch(() => {});
      throw err;
    }

    setProfiles((prev) => [...prev, created]);
    try { track('cv_profile_created', { area: data.area, seniority: data.seniority, lang: data.lang, source: 'manual' }); } catch {}

    router.push(`/dashboard/curriculos/${resume.id}`);
  }

  async function handleDuplicate(profile: CvProfile) {
    try {
      const copy = await duplicateCvProfile(profile.id);
      setProfiles((prev) => [...prev, copy]);
      try { track('cv_profile_duplicated', { source_cv_id: profile.id }); } catch {}
      showToast('success', `"${profile.name}" duplicado.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Não foi possível duplicar.');
    }
  }

  async function handleArchive(profile: CvProfile) {
    if (!window.confirm(`Arquivar "${profile.name}"? Ele não aparecerá mais na biblioteca.`)) return;
    try {
      await archiveCvProfile(profile.id);
      setProfiles((prev) => prev.filter((p) => p.id !== profile.id));
      try { track('cv_profile_archived', { cv_id: profile.id, was_primary: profile.isPrimary }); } catch {}
      showToast('success', 'Currículo arquivado.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Não foi possível arquivar.');
    }
  }

  async function handleSetPrimary(profile: CvProfile) {
    try {
      await setPrimaryCvProfile(profile.id);
      setProfiles((prev) => prev.map((p) => ({ ...p, isPrimary: p.id === profile.id })));
      showToast('success', `"${profile.name}" definido como currículo base.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Não foi possível alterar o currículo base.');
    }
  }

  async function handleLinkAndEdit(profile: CvProfile) {
    const resumeId = await linkResumeToProfile(profile.id);
    setProfiles((prev) => prev.map((p) => p.id === profile.id ? { ...p, sourceResumeId: resumeId } : p));
    router.push(`/dashboard/curriculos/${resumeId}`);
  }

  function handleTranslated(profile: CvProfile) {
    setProfiles((prev) => [...prev, profile]);
    setModalMode(null);
    showToast('success', `"${profile.name}" criado com sucesso.`);
    if (profile.sourceResumeId) {
      router.push(`/dashboard/curriculos/${profile.sourceResumeId}`);
    }
  }

  async function handleConfirmRetranslate() {
    if (!retranslateTarget) return;
    setRetranslating(true);
    try {
      const updated = await retranslateCvProfile(retranslateTarget.id);
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast('success', `"${updated.name}" retraduzido com sucesso.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Não foi possível retraduzir.');
    } finally {
      setRetranslating(false);
      setRetranslateTarget(null);
    }
  }

  const subtitle = loading ? 'Carregando...' : `${profiles.length} ${profiles.length === 1 ? 'currículo' : 'currículos'}`;

  return (
    <div className="space-y-6">
      <UpgradeModal isOpen={showPlanGate} onClose={() => setShowPlanGate(false)} variant="plan" />

      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3.5 rounded-xl shadow-lg font-semibold text-sm text-white animate-fade-up ${toast.type === 'success' ? 'bg-success' : 'bg-danger'}`}>
          {toast.message}
        </div>
      )}

      <PageHeader
        title="Biblioteca de Currículos"
        subtitle={subtitle}
        actions={
          !loading && profiles.length > 0 ? (
            <Button variant="primary" size="md" onClick={openCreate}>
              + Novo currículo
            </Button>
          ) : undefined
        }
      />

      {error && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold text-sm">{error}</div>
      )}

      {/* Filtros */}
      {!loading && profiles.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-surface-muted rounded-xl p-1 overflow-x-auto [scrollbar-width:none]">
            <button
              onClick={() => setAreaFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${areaFilter === 'all' ? 'bg-surface text-dark shadow-sm' : 'text-muted hover:text-dark'}`}
            >
              Todas
            </button>
            {AREAS.filter((a) => profiles.some((p) => p.area === a)).map((area) => (
              <button
                key={area}
                onClick={() => setAreaFilter(areaFilter === area ? 'all' : area)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${areaFilter === area ? 'bg-surface text-dark shadow-sm' : 'text-muted hover:text-dark'}`}
              >
                {area}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-surface-muted rounded-xl p-1">
            {SENIORITIES.filter((s) => profiles.some((p) => p.seniority === s)).map((s) => (
              <button
                key={s}
                onClick={() => setSeniorityFilter(seniorityFilter === s ? 'all' : s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${seniorityFilter === s ? 'bg-surface text-dark shadow-sm' : 'text-muted hover:text-dark'}`}
              >
                {s}
              </button>
            ))}
          </div>

          {profiles.some((p, _, arr) => arr.some((q) => q.lang !== p.lang)) && (
            <div className="flex items-center gap-1 bg-surface-muted rounded-xl p-1">
              {LANGS.filter((l) => profiles.some((p) => p.lang === l.value)).map((l) => (
                <button
                  key={l.value}
                  onClick={() => setLangFilter(langFilter === l.value ? 'all' : l.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${langFilter === l.value ? 'bg-surface text-dark shadow-sm' : 'text-muted hover:text-dark'}`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          )}

          {hasFilters && (
            <button
              onClick={() => { setAreaFilter('all'); setSeniorityFilter('all'); setLangFilter('all'); }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-muted hover:text-dark hover:bg-surface-muted transition-colors"
            >
              <Icon name="X" size={12} strokeWidth={2.5} />
              Limpar
            </button>
          )}
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
        </div>
      )}

      {!loading && profiles.length === 0 && !error && <EmptyState onNew={openCreate} />}

      {!loading && profiles.length > 0 && filtered.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <Icon name="Filter" size={28} strokeWidth={1.5} className="text-muted" />
          <p className="text-dark font-semibold">Nenhum currículo para este filtro</p>
          <button
            onClick={() => { setAreaFilter('all'); setSeniorityFilter('all'); setLangFilter('all'); }}
            className="text-sm text-accent hover:underline font-semibold"
          >
            Limpar filtros
          </button>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[...filtered].sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0)).map((profile) => (
            <CvProfileCard
              key={profile.id}
              profile={profile}
              onEdit={openEdit}
              onDuplicate={handleDuplicate}
              onArchive={handleArchive}
              onSetPrimary={handleSetPrimary}
              onRetranslate={(p) => setRetranslateTarget(p)}
              onLinkAndEdit={handleLinkAndEdit}
            />
          ))}
        </div>
      )}

      {/* Picker: como criar? */}
      <NovoCvModal
        isOpen={showPicker}
        onClose={() => setShowPicker(false)}
        onPickManual={() => setModalMode('create')}
        onPickFromBase={() => setModalMode('create-from-base')}
        onPickTranslate={() => setModalMode('translate')}
        onUpgrade={() => setShowPlanGate(true)}
        onCreatedFromPdf={handleCreatedFromPdf}
        onError={(msg) => showToast('error', msg)}
        isPro={isPro}
        cvBase={cvBase}
      />

      {/* CvFocusModal: metadados (criar manual, criar do Base ou editar foco) */}
      <CvFocusModal
        isOpen={modalMode !== null && modalMode !== 'translate'}
        editTarget={modalMode === 'edit' ? modalTarget : undefined}
        duplicateName={modalMode === 'duplicate' ? duplicateName : undefined}
        fromBase={modalMode === 'create-from-base'}
        onClose={() => { setModalMode(null); setModalTarget(undefined); setDuplicateName(undefined); }}
        onSave={handleSave}
      />

      {/* CvTranslateModal: tradução persistente para EN/ES */}
      <CvTranslateModal
        isOpen={modalMode === 'translate'}
        cvBase={cvBase}
        isPro={isPro}
        onTranslated={handleTranslated}
        onClose={() => setModalMode(null)}
      />

      {/* Confirmação de retradução */}
      <Modal
        isOpen={retranslateTarget !== null}
        onClose={() => !retranslating && setRetranslateTarget(null)}
        title="Retraduzir do Base"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-dark leading-relaxed">
            Esta ação irá sobrescrever todo o conteúdo de{' '}
            <span className="font-semibold">&quot;{retranslateTarget?.name}&quot;</span>{' '}
            com a nova tradução do Base. Edições manuais feitas nesta variação serão perdidas.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setRetranslateTarget(null)}
              disabled={retranslating}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-border text-dark hover:bg-surface-muted transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirmRetranslate}
              disabled={retranslating}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-60 flex items-center justify-center gap-2"
              style={{ background: 'var(--gradient-cta)' }}
            >
              {retranslating ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Icon name="RefreshCw" size={14} strokeWidth={2.5} />
              )}
              {retranslating ? 'Retraduzindo...' : 'Retraduzir'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
