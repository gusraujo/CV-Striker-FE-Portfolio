'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { createResume, deleteResume, importLinkedInProfileFromPdf, importResumeFromPdf, updateResume, getMyProfile, updateMyProfile } from '@/lib/api';
import { getSafeErrorMessage } from '@/lib/error-messages';
import { Icon } from '@/components/shared/Icon';
import { useRotatingMessage } from '@/hooks/useRotatingMessage';

type Step = 'choose' | 'importPdf' | 'importLinkedIn';
const LINKEDIN_IMPORT_NOTE_KEY = 'cv-striker-linkedin-import-note';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export function NovoCurriculoModal({ isOpen, onClose }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<Step>('choose');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  const handleClose = useCallback(() => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 320);
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      getMyProfile().then((profile) => {
        if (profile.linkedin) setLinkedinUrl(profile.linkedin);
      }).catch(() => {});
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        setStep('choose');
        setError(null);
        setLoading(false);
        setDragging(false);
        setLinkedinUrl('');
      }, 300);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') handleClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleClose]);

  const handleManual = async () => {
    setLoading(true);
    setError(null);
    try {
      const created = await createResume({
        name: 'Novo Currículo',
        templateId: null, summary: '',
        skills: { technical: [], soft: [] },
        experiences: [], education: [], certifications: [], languages: [], projects: [], pdfImportedAt: null,
      });
      onClose();
      router.push(`/dashboard/curriculos/${created.id}`);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível criar o currículo. Tente novamente.'));
      setLoading(false);
    }
  };

  const handleLinkedInPdf = async (file: File) => {
    if (file.type !== 'application/pdf') { setError('Envie um arquivo PDF.'); return; }
    setLoading(true);
    setError(null);
    try {
      const name = file.name.replace(/\.pdf$/i, '').slice(0, 80) || 'Currículo LinkedIn';
      const created = await createResume({
        name, templateId: null, summary: '',
        skills: { technical: [], soft: [] },
        experiences: [], education: [], certifications: [], languages: [], projects: [], pdfImportedAt: null,
      });
      try {
        const extracted = await importLinkedInProfileFromPdf(file);
        await updateResume(created.id, { ...extracted, name });
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem(
            LINKEDIN_IMPORT_NOTE_KEY,
            'Criamos um primeiro rascunho a partir do seu PDF do LinkedIn. Vale revisar resumo, descrições e datas antes de seguir.',
          );
        }
      } catch (err) {
        await deleteResume(created.id).catch(() => {});
        setError(getSafeErrorMessage(err, 'Não foi possível importar o PDF. Verifique o arquivo e tente novamente.'));
        setLoading(false);
        return;
      }
      if (linkedinUrl.trim()) updateMyProfile({ linkedin: linkedinUrl.trim() }).catch(() => {});
      router.push(`/dashboard/curriculos/${created.id}`);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível criar o currículo. Tente novamente.'));
      setLoading(false);
    }
  };

  const handleFile = async (file: File) => {
    if (file.type !== 'application/pdf') { setError('Envie um arquivo PDF.'); return; }
    setLoading(true);
    setError(null);
    try {
      const created = await createResume({
        name: file.name.replace(/\.pdf$/i, '').slice(0, 80) || 'Currículo Importado',
        templateId: null, summary: '',
        skills: { technical: [], soft: [] },
        experiences: [], education: [], certifications: [], languages: [], projects: [], pdfImportedAt: null,
      });
      try {
        const extracted = await importResumeFromPdf(created.id, file);
        await updateResume(created.id, extracted);
      } catch (err) {
        await deleteResume(created.id).catch(() => {});
        setError(getSafeErrorMessage(err, 'Não foi possível importar o PDF. Verifique o arquivo e tente novamente.'));
        setLoading(false);
        return;
      }
      router.push(`/dashboard/curriculos/${created.id}`);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível criar o currículo. Tente novamente.'));
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: 'rgba(36,22,75,0.35)',
        animation: isClosing
          ? 'backdropOut 0.32s cubic-bezier(0.4,0,0.2,1) forwards'
          : 'backdropIn 0.2s ease both',
      }}
      onClick={(e) => { if (e.target === backdropRef.current) handleClose(); }}
    >
      <style>{`
        @keyframes backdropIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes backdropOut {
          from { opacity: 1; }
          to   { opacity: 0; }
        }
        @keyframes modalIn {
          from { opacity: 0; transform: translateY(12px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes modalOut {
          0%   { opacity: 1; transform: scale(1) translateY(0); }
          40%  { transform: scale(0.97) translateY(2px); }
          100% { opacity: 0; transform: scale(0.93) translateY(6px); }
        }
        @keyframes stepIn {
          from { opacity: 0; transform: translateX(10px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>

      <div
        className="relative w-full bg-surface rounded-2xl shadow-xl border"
        style={{
          maxWidth: 480,
          borderColor: 'var(--color-border)',
          animation: isClosing
            ? 'modalOut 0.32s cubic-bezier(0.4,0,0.2,1) forwards'
            : 'modalIn 0.22s cubic-bezier(0.16,1,0.3,1) both',
        }}
      >
        {/* Fechar */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-10 w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
          style={{ color: 'var(--color-muted)' }}
          onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-hover)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
          aria-label="Fechar"
        >
          <Icon name="X" size={15} strokeWidth={2.2} />
        </button>

        {/* ── STEP: escolha ── */}
        {step === 'choose' && (
          <div className="p-7" style={{ animation: 'stepIn 0.18s ease both' }}>
            <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'var(--color-accent)' }}>
              Novo currículo
            </p>
            <h2 className="text-xl font-bold mb-5" style={{ color: 'var(--color-dark)', fontFamily: 'var(--font-family-display)' }}>
              Escolha como trazer seu currículo
            </h2>

            <div className="flex flex-col gap-2">
              <OptionRow
                icon="PenLine"
                label="Criar manualmente"
                description="Começa do zero, com todos os campos abertos para edição"
                onClick={handleManual}
                disabled={loading}
              />
              <OptionRow
                icon="FileText"
                label="Importar PDF"
                description="Envia um currículo pronto e preenche os campos para revisão"
                onClick={() => setStep('importPdf')}
                disabled={loading}
              />
              <OptionRow
                icon="Linkedin"
                label="Otimizar Linkedin"
                description="Cria um rascunho editável a partir do PDF exportado do seu perfil"
                onClick={() => setStep('importLinkedIn')}
                disabled={loading}
              />
            </div>

            {error && <ErrorBanner message={error} />}
          </div>
        )}

        {/* ── STEP: importar PDF ── */}
        {step === 'importPdf' && (
          <div className="p-7" style={{ animation: 'stepIn 0.18s ease both' }}>
            <BackButton onClick={() => { setStep('choose'); setError(null); }} />
            <h2 className="text-xl font-bold mb-1" style={{ color: 'var(--color-dark)', fontFamily: 'var(--font-family-display)' }}>
              Importar PDF
            </h2>
            <p className="text-sm mb-5" style={{ color: 'var(--color-muted)' }}>
              Extraímos os dados automaticamente para você revisar e ajustar.
            </p>

            <DropZone
              dragging={dragging}
              loading={loading}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => !loading && fileInputRef.current?.click()}
            />

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />

            {error && <ErrorBanner message={error} />}

            <p className="text-xs text-center mt-4" style={{ color: 'var(--color-text-light)' }}>
              Apenas PDF · máx. 10 MB
            </p>
          </div>
        )}

        {/* ── STEP: importar LinkedIn ── */}
        {step === 'importLinkedIn' && (
          <div className="p-7" style={{ animation: 'stepIn 0.18s ease both' }}>
            <BackButton onClick={() => { setStep('choose'); setError(null); }} />
            <h2 className="text-xl font-bold mb-1" style={{ color: 'var(--color-dark)', fontFamily: 'var(--font-family-display)' }}>
              Otimizar Linkedin
            </h2>
            <p className="text-sm mb-5" style={{ color: 'var(--color-muted)' }}>
              O LinkedIn não permite acesso direto. Exporte o PDF em 3 cliques, gere um rascunho e revise no editor.
            </p>

            <div className="flex flex-col gap-1.5 mb-5">
              {[
                'Abra seu perfil no LinkedIn',
                'Clique em "Mais" → "Salvar como PDF"',
                'Faça o upload do PDF aqui abaixo',
              ].map((text, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-xl px-4 py-2.5 border"
                  style={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)' }}
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{ background: 'var(--color-accent)' }}
                  >
                    {i + 1}
                  </span>
                  <p className="text-sm" style={{ color: 'var(--color-dark)' }}>{text}</p>
                </div>
              ))}
            </div>

            <div
              className="mb-5 rounded-xl border px-4 py-3 text-sm"
              style={{ background: 'rgba(74,144,217,0.06)', borderColor: 'rgba(74,144,217,0.18)', color: 'var(--color-dark)' }}
            >
              Esse fluxo cria um primeiro rascunho editável. Nome, experiências e formação costumam entrar bem. Resumo, descrições e datas merecem uma revisão rápida no editor.
            </div>

            <DropZone
              dragging={dragging}
              loading={loading}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleLinkedInPdf(f); }}
              onClick={() => !loading && fileInputRef.current?.click()}
              compact
            />

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleLinkedInPdf(f); }}
            />

            <div className="mt-4">
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-muted)' }}>
                URL do perfil <span className="font-normal normal-case" style={{ color: 'var(--color-text-light)' }}>(opcional)</span>
              </label>
              <input
                type="text"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/seu-perfil"
                className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none transition-colors"
                style={{
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-surface)',
                  color: 'var(--color-dark)',
                }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--color-accent)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(107,79,255,0.12)'; }}
                onBlur={e => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.boxShadow = 'none'; }}
              />
            </div>

            {error && <ErrorBanner message={error} />}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

/* ── Sub-componentes locais ─────────────────────────────── */

function OptionRow({
  icon, label, description, onClick, disabled, comingSoon,
}: {
  icon: string; label: string; description: string;
  onClick: () => void; disabled?: boolean; comingSoon?: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={comingSoon ? undefined : onClick}
      disabled={disabled || comingSoon}
      className="flex items-center gap-4 w-full text-left rounded-xl px-3 py-3 disabled:opacity-50"
      style={{
        transform: !comingSoon && hovered ? 'translateX(3px)' : 'translateX(0)',
        transition: 'transform 350ms cubic-bezier(0.22, 1, 0.36, 1)',
        background: 'transparent',
        opacity: comingSoon ? 0.4 : 1,
        cursor: comingSoon ? 'default' : 'pointer',
      }}
      onMouseEnter={() => !comingSoon && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Ícone com gradiente da marca via SVG linearGradient */}
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient id="brandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6b4fff" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        </defs>
      </svg>
      <span
        className="shrink-0"
        style={{ color: hovered ? 'var(--color-accent)' : 'var(--color-muted)', transition: 'color 200ms ease' }}
      >
        <Icon
          name={icon as Parameters<typeof Icon>[0]['name']}
          size={22}
          strokeWidth={1.8}
          style={{ stroke: 'url(#brandGrad)' }}
        />
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p
            className="text-sm font-semibold leading-tight"
            style={{
              color: hovered ? 'var(--color-dark)' : 'var(--color-dark)',
              fontFamily: 'var(--font-family-display)',
            }}
          >
            {label}
          </p>
          {comingSoon && (
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--color-muted)', background: 'var(--color-surface-muted)', borderRadius: 4, padding: '1px 6px' }}>
              Em breve
            </span>
          )}
        </div>
        <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted)' }}>{description}</p>
      </div>
      {!comingSoon && (
        <Icon
          name="ChevronRight"
          size={15}
          strokeWidth={2}
          style={{
            color: hovered ? 'var(--color-muted)' : 'var(--color-text-light)',
            transition: 'color 200ms ease',
          }}
          className="shrink-0"
        />
      )}
    </button>
  );
}

function DropZone({
  dragging, loading, onDragOver, onDragLeave, onDrop, onClick, compact,
}: {
  dragging: boolean; loading: boolean;
  onDragOver: React.DragEventHandler; onDragLeave: React.DragEventHandler;
  onDrop: React.DragEventHandler; onClick: () => void; compact?: boolean;
}) {
  const { message, visible } = useRotatingMessage(loading);
  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={onClick}
      className="rounded-xl border-2 border-dashed transition-all duration-150 cursor-pointer flex flex-col items-center justify-center gap-2"
      style={{
        padding: compact ? '24px 16px' : '36px 16px',
        borderColor: dragging ? 'var(--color-accent)' : 'var(--color-border)',
        background: dragging ? 'var(--color-accent-subtle)' : 'var(--color-bg)',
      }}
    >
      {loading ? (
        <>
          <span className="block w-6 h-6 border-2 rounded-full animate-spin"
            style={{ borderColor: 'rgba(107,79,255,0.2)', borderTopColor: 'var(--color-accent)' }} />
          <p className="text-sm font-medium transition-opacity duration-300" style={{ color: 'var(--color-muted)', opacity: visible ? 1 : 0 }}>{message}</p>
        </>
      ) : (
        <>
          <span style={{ color: dragging ? 'var(--color-accent)' : 'var(--color-text-light)' }}>
            <Icon name={dragging ? 'FolderOpen' : 'Upload'} size={22} strokeWidth={1.6} />
          </span>
          <p className="text-sm font-medium" style={{ color: 'var(--color-dark)' }}>
            {dragging ? 'Solte para enviar' : 'Arraste o PDF aqui'}
          </p>
          <p className="text-xs" style={{ color: 'var(--color-text-light)' }}>ou clique para selecionar</p>
        </>
      )}
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1 text-xs font-medium mb-4 transition-colors"
      style={{ color: 'var(--color-muted)' }}
      onMouseEnter={e => (e.currentTarget.style.color = 'var(--color-dark)')}
      onMouseLeave={e => (e.currentTarget.style.color = 'var(--color-muted)')}
    >
      <Icon name="ArrowLeft" size={13} strokeWidth={2} />
      Voltar
    </button>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="mt-4 flex items-start gap-2 rounded-xl px-4 py-3 text-sm"
      style={{ background: 'rgba(217,75,99,0.07)', color: 'var(--color-danger)', border: '1px solid rgba(217,75,99,0.18)' }}>
      <Icon name="AlertCircle" size={15} strokeWidth={2} className="shrink-0 mt-0.5" />
      {message}
    </div>
  );
}
