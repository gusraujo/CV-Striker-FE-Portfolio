'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { getMyResumes, deleteResume } from '@/lib/api';
import { ResumeListItem } from '@/lib/types';
import { NovoCurriculoModal } from '@/components/curriculos/NovoCurriculoModal';
import { Icon } from '@/components/shared/Icon';

function DeleteConfirmModal({
  resume,
  onConfirm,
  onCancel,
  loading,
}: {
  resume: ResumeListItem;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [onCancel]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(36,22,75,0.35)', animation: 'backdropIn 0.2s ease both' }}
      onClick={(e) => { if (e.currentTarget === e.target) onCancel(); }}
    >
      <style>{`
        @keyframes backdropIn { from { opacity:0 } to { opacity:1 } }
        @keyframes modalIn { from { opacity:0; transform:translateY(12px) scale(0.98) } to { opacity:1; transform:translateY(0) scale(1) } }
      `}</style>

      <div
        className="relative w-full bg-surface rounded-2xl shadow-xl border"
        style={{ maxWidth: 420, borderColor: 'var(--color-border)', animation: 'modalIn 0.22s cubic-bezier(0.16,1,0.3,1) both' }}
      >
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 z-10 w-7 h-7 flex items-center justify-center rounded-lg transition-colors text-muted hover:bg-surface-muted"
          aria-label="Fechar"
        >
          <Icon name="X" size={15} strokeWidth={2.2} />
        </button>

        <div className="p-7">
          <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'var(--color-danger)' }}>
            Ação irreversível
          </p>
          <h2 className="text-xl font-bold mb-2 text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
            Excluir currículo?
          </h2>
          <p className="text-sm text-muted mb-6">
            <span className="font-semibold text-dark">&quot;{resume.name}&quot;</span> será excluído e não poderá ser recuperado.
          </p>

          <div className="flex gap-3">
            <Button variant="secondary" size="md" className="flex-1" onClick={onCancel} disabled={loading}>
              Cancelar
            </Button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="relative overflow-hidden group flex-1 flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] shadow-sm"
              style={{ background: 'var(--color-danger)' }}
            >
              <span aria-hidden className="absolute inset-0 -translate-x-[120%] group-hover:translate-x-[120%] transition-transform duration-500 skew-x-12 pointer-events-none" style={{ background: 'rgba(255,255,255,0.15)' }} />
              <span className="relative z-10">
                {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin inline-block" /> : 'Excluir'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function CurriculosPage() {
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ResumeListItem | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchResumes = () => {
    setLoading(true);
    getMyResumes()
      .then(setResumes)
      .catch(() => setError('Não foi possível carregar seus currículos. Tente novamente.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const handleDelete = (resume: ResumeListItem) => {
    setDeleteTarget(resume);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    try {
      await deleteResume(deleteTarget.id);
      setResumes((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('success', 'Currículo excluído.');
    } catch {
      showToast('error', 'Não foi possível excluir o currículo. Tente novamente.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="space-y-8">

      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-6 py-4 rounded-xl shadow-lg font-semibold text-white animate-fade-up ${
            toast.type === 'success' ? 'bg-success' : 'bg-danger'
          }`}
        >
          {toast.message}
        </div>
      )}

      <PageHeader
        title="Meus Currículos"
        subtitle="Gerencie seus currículos cadastrados"
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={() => {
              if (resumes.length >= 3) {
                showToast('error', 'Você atingiu o limite de 3 currículos. Exclua um para criar outro.');
              } else {
                setModalOpen(true);
              }
            }}
            data-tutorial="btn-novo-curriculo"
          >
            + Novo Currículo
          </Button>
        }
      />

      {/* Error */}
      {error && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold text-sm">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && <LoadingSpinner message="Carregando currículos..." />}

      {/* Empty state */}
      {!loading && resumes.length === 0 && !error && (
        <Card hoverable={false} className="text-center py-10">
          <div className="w-14 h-14 rounded-2xl bg-surface-muted flex items-center justify-center text-muted mx-auto mb-3">
            <Icon name="FileText" size={24} strokeWidth={1.5} />
          </div>
          <p className="font-medium text-dark mb-1">Nenhum currículo cadastrado</p>
          <p className="text-sm text-dark/50">Crie seu primeiro currículo para começar a analisar vagas com compatibilidade precisa.</p>
        </Card>
      )}


      {/* Grid */}
      {!loading && resumes.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {resumes.map((r) => (
            <Card key={r.id} hoverable className="flex flex-col gap-4">
              {/* Header */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center font-bold text-accent text-lg shrink-0">
                  {r.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-dark truncate">{r.name}</p>
                  {r.templateId && (
                    <span className="text-xs bg-accent/10 text-accent font-semibold px-2 py-0.5 rounded-full">
                      Template {r.templateId}
                    </span>
                  )}
                </div>
              </div>

              {/* Dates */}
              <div className="space-y-1 text-sm text-dark/60">
                <p suppressHydrationWarning>Criado em {formatDate(r.createdAt)}</p>
                <p suppressHydrationWarning>Atualizado em {formatDate(r.updatedAt)}</p>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2 border-t border-border">
                <Link href={`/dashboard/curriculos/${r.id}`} className="flex-1">
                  <Button variant="primary" size="sm" className="w-full">
                    Editar
                  </Button>
                </Link>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleDelete(r)}
                  isLoading={deletingId === r.id}
                >
                  Excluir
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <NovoCurriculoModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />

      {deleteTarget && (
        <DeleteConfirmModal
          resume={deleteTarget}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
          loading={deletingId === deleteTarget.id}
        />
      )}
    </div>
  );
}
