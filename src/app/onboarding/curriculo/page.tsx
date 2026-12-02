'use client';

import { useState, useRef } from 'react';
import { useRotatingMessage } from '@/hooks/useRotatingMessage';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { Icon } from '@/components/shared/Icon';
import { createResume, deleteResume, importResumeFromPdf, updateResume, updateMyProfile } from '@/lib/api';

type Status = 'idle' | 'uploading' | 'success';

export default function OnboardingCurriculoPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (file.type !== 'application/pdf') {
      setError('Envie um arquivo PDF.');
      return;
    }
    setStatus('uploading');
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
      } catch {
        await deleteResume(created.id).catch(() => {});
        setError('Não foi possível importar o PDF. Verifique o arquivo e tente novamente.');
        setStatus('idle');
        return;
      }
      await updateMyProfile({ name: '', phone: '', city: '', state: '', linkedin: '', github: '' }).catch(() => {});
      setStatus('success');
      setTimeout(() => router.push('/dashboard/analisar'), 1000);
    } catch {
      setError('Não foi possível criar o currículo. Tente novamente.');
      setStatus('idle');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const loading = status === 'uploading';
  const { message: loadingMessage, visible: loadingVisible } = useRotatingMessage(loading);

  return (
    <div className="page-enter min-h-screen bg-bg flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">

        <div className="text-center mb-8">
          <Link href="/" className="inline-block mb-6">
            <Image src="/Logo.png" alt="CV Striker" width={400} height={128} className="h-24 sm:h-36 w-auto mx-auto" priority />
          </Link>
          <h2 className="text-xl sm:text-2xl font-bold text-dark mb-2">Importe seu currículo</h2>
          <p className="text-dark/50 text-sm">
            Extraímos os dados automaticamente para você analisar vagas na hora.
          </p>
        </div>

        <Card hoverable={false}>
          {status === 'success' ? (
            <div className="flex flex-col items-center gap-4 py-6">
              <div className="w-16 h-16 bg-sage/15 rounded-full flex items-center justify-center">
                <Icon name="Check" size={28} strokeWidth={2.5} className="text-sage" />
              </div>
              <p className="font-bold text-dark">Currículo importado!</p>
              <p className="text-sm text-dark/50">Redirecionando para analisar vagas...</p>
            </div>
          ) : (
            <>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => !loading && fileInputRef.current?.click()}
                className="rounded-xl border-2 border-dashed transition-all duration-150 cursor-pointer flex flex-col items-center justify-center gap-2"
                style={{
                  padding: '36px 16px',
                  borderColor: dragging ? 'var(--color-accent)' : 'var(--color-border)',
                  background: dragging ? 'var(--color-accent-subtle)' : 'var(--color-bg)',
                }}
              >
                {loading ? (
                  <>
                    <span className="block w-6 h-6 border-2 rounded-full animate-spin"
                      style={{ borderColor: 'rgba(107,79,255,0.2)', borderTopColor: 'var(--color-accent)' }} />
                    <p className="text-sm font-medium text-muted transition-opacity duration-300" style={{ opacity: loadingVisible ? 1 : 0 }}>{loadingMessage}</p>
                  </>
                ) : (
                  <>
                    <Icon name={dragging ? 'FolderOpen' : 'Upload'} size={22} strokeWidth={1.6}
                      style={{ color: dragging ? 'var(--color-accent)' : 'var(--color-text-light)' }} />
                    <p className="text-sm font-medium text-dark">
                      {dragging ? 'Solte para enviar' : 'Arraste o PDF aqui'}
                    </p>
                    <p className="text-xs text-dark/40">ou clique para selecionar · máx. 10 MB</p>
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
                <div className="mt-4 flex items-start gap-2 rounded-xl px-4 py-3 text-sm bg-coral/10 border border-coral/20 text-coral">
                  <Icon name="AlertCircle" size={15} strokeWidth={2} className="shrink-0 mt-0.5" />
                  {error}
                </div>
              )}

              <div className="mt-4">
                <Button variant="secondary" size="lg" onClick={() => router.push('/dashboard')} disabled={loading} className="w-full">
                  Pular por agora
                </Button>
              </div>
            </>
          )}
        </Card>

      </div>
    </div>
  );
}
