'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { syncCvProfileWithBase } from '@/lib/api';
import { CvSyncDiff, ResumeVariantData } from '@/lib/types';
import { getSafeErrorMessage } from '@/lib/error-messages';
import { Icon } from '@/components/shared/Icon';

const SYNC_FIELDS: { key: keyof ResumeVariantData; label: string }[] = [
  { key: 'summary', label: 'Resumo profissional' },
  { key: 'experiences', label: 'Experiências' },
  { key: 'education', label: 'Formação' },
  { key: 'skills', label: 'Habilidades' },
  { key: 'certifications', label: 'Certificações' },
  { key: 'languages', label: 'Idiomas' },
  { key: 'projects', label: 'Projetos' },
  { key: 'awards', label: 'Premiações' },
];

function fieldSummary(key: keyof ResumeVariantData, before: Partial<ResumeVariantData>, after: Partial<ResumeVariantData>): string {
  if (key === 'summary') {
    const b = typeof before.summary === 'string' ? before.summary : '';
    const a = typeof after.summary === 'string' ? after.summary : '';
    if (b === a) return 'Sem alteração';
    return `${b ? `"${b.slice(0, 40)}…"` : '(vazio)'} → "${a.slice(0, 40)}…"`;
  }
  const bVal = before[key];
  const aVal = after[key];
  const bCount = Array.isArray(bVal) ? bVal.length : 0;
  const aCount = Array.isArray(aVal) ? aVal.length : 0;
  if (bCount === aCount) return `${aCount} item${aCount !== 1 ? 's' : ''} (sem alteração)`;
  return `${bCount} → ${aCount} item${aCount !== 1 ? 's' : ''}`;
}

interface Props {
  isOpen: boolean;
  profileId: string;
  profileName: string;
  onClose: () => void;
  onSynced: () => void;
}

export function CvSyncDiffModal({ isOpen, profileId, profileName, onClose, onSynced }: Props) {
  const [diff, setDiff] = useState<CvSyncDiff | null>(null);
  const [loadingDiff, setLoadingDiff] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFields, setSelectedFields] = useState<Set<string>>(new Set());
  const [isClosing, setIsClosing] = useState(false);
  const backdropRef = useRef<HTMLDivElement>(null);

  const handleClose = useCallback(() => {
    setIsClosing(true);
    setTimeout(() => { setIsClosing(false); onClose(); }, 280);
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => { setDiff(null); setError(null); setSelectedFields(new Set()); }, 300);
      return;
    }
    setLoadingDiff(true);
    setError(null);
    const allFields = SYNC_FIELDS.map((f) => f.key);
    syncCvProfileWithBase(profileId, allFields, true)
      .then((result) => {
        if (result) {
          setDiff(result as CvSyncDiff);
          setSelectedFields(new Set(allFields));
        }
      })
      .catch((err) => setError(getSafeErrorMessage(err, 'Não foi possível carregar as diferenças. Tente novamente.')))
      .finally(() => setLoadingDiff(false));
  }, [isOpen, profileId]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') handleClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [isOpen, handleClose]);

  const toggleField = (key: string) => {
    setSelectedFields((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleApply = async () => {
    if (selectedFields.size === 0) return;
    setApplying(true);
    setError(null);
    try {
      await syncCvProfileWithBase(profileId, [...selectedFields]);
      onSynced();
      handleClose();
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível aplicar as atualizações. Tente novamente.'));
    } finally {
      setApplying(false);
    }
  };

  if (!isOpen) return null;

  const changedFields = SYNC_FIELDS.filter((f) => {
    if (!diff) return false;
    return f.key in diff.before || f.key in diff.after;
  });

  return createPortal(
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: 'rgba(36,22,75,0.35)',
        animation: isClosing ? 'backdropOut 0.28s ease forwards' : 'backdropIn 0.2s ease both',
      }}
      onClick={(e) => { if (e.target === backdropRef.current) handleClose(); }}
    >
      <style>{`
        @keyframes backdropIn { from { opacity:0 } to { opacity:1 } }
        @keyframes backdropOut { from { opacity:1 } to { opacity:0 } }
        @keyframes modalIn { from { opacity:0; transform:translateY(10px) scale(0.98) } to { opacity:1; transform:translateY(0) scale(1) } }
        @keyframes modalOut { from { opacity:1 } to { opacity:0; transform:scale(0.95) } }
      `}</style>
      <div
        className="relative w-full bg-surface rounded-2xl shadow-xl border overflow-hidden"
        style={{
          maxWidth: 520,
          borderColor: 'var(--color-border)',
          animation: isClosing ? 'modalOut 0.28s ease forwards' : 'modalIn 0.22s cubic-bezier(0.16,1,0.3,1) both',
        }}
      >
        <button onClick={handleClose} className="absolute top-4 right-4 z-10 w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:bg-surface-muted transition-colors" aria-label="Fechar">
          <Icon name="X" size={15} strokeWidth={2.2} />
        </button>

        <div className="p-7">
          <p className="text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: '#d97706' }}>
            Base atualizado
          </p>
          <h2 className="text-xl font-bold mb-1 text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
            Atualizar variação com o Base
          </h2>
          <p className="text-sm text-muted mb-6">
            Escolha quais seções de <span className="font-semibold text-dark">{profileName}</span> devem ser substituídas pelos dados do Currículo Base.
          </p>

          {loadingDiff && (
            <div className="flex items-center justify-center gap-3 py-8">
              <span className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: 'rgba(107,79,255,0.15)', borderTopColor: 'var(--color-accent)' }} />
              <p className="text-sm text-muted">Carregando diferenças...</p>
            </div>
          )}

          {!loadingDiff && diff && (
            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {changedFields.length === 0 ? (
                <div className="text-center py-6 text-sm text-muted">
                  Nenhuma diferença encontrada. A variação já está sincronizada.
                </div>
              ) : changedFields.map((f) => {
                const summary = fieldSummary(f.key, diff.before, diff.after);
                const noChange = summary.includes('sem alteração');
                return (
                  <label
                    key={f.key}
                    className="flex items-start gap-3 px-4 py-3 rounded-xl cursor-pointer transition-colors hover:bg-surface-muted"
                    style={{ opacity: noChange ? 0.5 : 1 }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedFields.has(f.key)}
                      onChange={() => toggleField(f.key)}
                      disabled={noChange}
                      className="mt-0.5 accent-[color:var(--color-accent)]"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-dark">{f.label}</p>
                      <p className="text-xs text-muted mt-0.5 truncate">{summary}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl px-4 py-3 text-sm mt-4"
              style={{ background: 'rgba(217,75,99,0.07)', color: 'var(--color-danger)', border: '1px solid rgba(217,75,99,0.18)' }}>
              <Icon name="AlertCircle" size={15} strokeWidth={2} className="shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          {!loadingDiff && (
            <div className="flex gap-3 mt-6">
              <button type="button" onClick={handleClose} disabled={applying} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-semibold text-muted hover:bg-hover transition-colors disabled:opacity-50">
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={applying || selectedFields.size === 0 || (diff !== null && changedFields.length === 0)}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                style={{ background: '#d97706' }}
              >
                {applying ? (
                  <span className="inline-flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Aplicando...
                  </span>
                ) : `Aplicar ${selectedFields.size} seção${selectedFields.size !== 1 ? 'ões' : ''}`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
