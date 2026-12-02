'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Icon } from '@/components/shared/Icon';
import { getMyResumes, importLinkedInFromResume, importLinkedInProfileFromPdf, importLinkedInFromText } from '@/lib/api';
import { getSafeErrorMessage } from '@/lib/error-messages';
import { Resume, ResumeListItem } from '@/lib/types';

type Tab = 'linkedin' | 'resume';

function formatPeriod(e: { startMonth?: string; startYear?: string; endMonth?: string; endYear?: string }): string {
  const start = [e.startMonth, e.startYear].filter(Boolean).join('/');
  const end   = [e.endMonth,   e.endYear  ].filter(Boolean).join('/') || 'Atual';
  return start ? `${start} – ${end}` : '';
}

function resumeToProfileText(r: Partial<Resume>): string {
  const parts: string[] = [];

  const latestRole = r.experiences?.[0];
  if (latestRole?.role) {
    const tech = latestRole.technologies?.slice(0, 4).join(' · ');
    parts.push(`HEADLINE\n${latestRole.role}${tech ? ` | ${tech}` : ''}`);
  }

  if (r.summary) parts.push(`SOBRE\n${r.summary}`);

  if (r.experiences?.length) {
    const expText = r.experiences.map(e => {
      const header  = [e.company, e.role].filter(Boolean).join(' | ');
      const period  = formatPeriod(e);
      const bullets = (e.description ?? []).filter(Boolean).map(l => `• ${l.trim()}`).join('\n');
      return [header, period, bullets].filter(Boolean).join('\n');
    }).join('\n\n');
    parts.push(`EXPERIÊNCIAS\n${expText}`);
  }

  const skills = [...(r.skills?.technical ?? []), ...(r.skills?.soft ?? [])];
  if (skills.length) parts.push(`COMPETÊNCIAS\n${skills.join(', ')}`);

  return parts.join('\n\n');
}

export default function LinkedInImportPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('linkedin');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [loadingResumes, setLoadingResumes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tabPill, setTabPill] = useState(false);

  useEffect(() => {
    if (activeTab === 'resume' && resumes.length === 0) {
      setLoadingResumes(true);
      getMyResumes()
        .then(setResumes)
        .catch(() => setResumes([]))
        .finally(() => setLoadingResumes(false));
    }
  }, [activeTab, resumes.length]);

  async function handleLinkedInSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) return;
    setSubmitting(true);
    setError(null);
    try {
      const extracted = await importLinkedInProfileFromPdf(selectedFile);
      const text = resumeToProfileText(extracted);
      if (!text || text.length < 50) {
        setError('Não foi possível extrair dados do PDF. Verifique se é um PDF exportado do LinkedIn.');
        return;
      }
      await importLinkedInFromText(text);
      router.push('/dashboard/linkedin');
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível importar o PDF agora.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResumeImport(resumeId: string) {
    setSubmitting(true);
    setError(null);
    try {
      await importLinkedInFromResume(resumeId);
      router.push('/dashboard/linkedin');
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível importar a partir do currículo agora.'));
    } finally {
      setSubmitting(false);
    }
  }

  const TABS = [
    { id: 'linkedin' as Tab, label: 'Importar do LinkedIn', icon: 'Linkedin' as const },
    { id: 'resume' as Tab,   label: 'De um currículo',      icon: 'Clipboard' as const },
  ];
  const activeTabIndex = TABS.findIndex((t) => t.id === activeTab);

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        eyebrow="LinkedIn"
        title="Importar perfil"
        subtitle="Escolha como deseja fornecer os dados do seu perfil LinkedIn"
        actions={
          <Link href="/dashboard/linkedin">
            <Button variant="secondary" size="sm">
              <Icon name="ArrowLeft" size={14} strokeWidth={2.5} />
              Voltar
            </Button>
          </Link>
        }
      />

      {/* Tab selector */}
      <div className="bg-surface-muted rounded-xl p-1">
        <div
          className="relative grid w-full"
          style={{ gridTemplateColumns: `repeat(${TABS.length}, 1fr)` }}
        >
          <div
            style={{
              position: 'absolute', top: 0, bottom: 0, left: 0,
              width: `${100 / TABS.length}%`,
              background: 'var(--color-surface)',
              borderRadius: 8,
              boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
              transform: `translateX(${activeTabIndex * 100}%)`,
              transition: tabPill ? 'transform 260ms cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
              pointerEvents: 'none',
            }}
          />
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => { setActiveTab(t.id); setTabPill(true); setError(null); setSelectedFile(null); }}
              className={`relative z-10 flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === t.id ? 'text-dark' : 'text-muted hover:text-dark'
              }`}
            >
              <Icon name={t.icon} size={14} strokeWidth={2.5} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger text-sm font-medium">
          {error}
        </div>
      )}

      {/* ── Tab: Importar do LinkedIn ─────────────────────────────────────── */}
      {activeTab === 'linkedin' && (
        <Card hoverable={false}>
          <div className="space-y-5">
            <div>
              <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                Como exportar o PDF do LinkedIn
              </p>
              <p className="text-sm text-muted mt-1">
                Siga os passos abaixo para gerar o PDF diretamente no LinkedIn e importar aqui.
              </p>
            </div>

            <ol className="space-y-3">
              {[
                'Abra o LinkedIn no navegador (computador).',
                'Acesse seu perfil clicando no seu nome ou foto.',
                'Clique no botão "Mais" (abaixo da sua foto de capa).',
                'Selecione "Salvar em PDF" no menu que aparecer.',
                'O PDF será baixado automaticamente. Faça o upload abaixo.',
              ].map((text, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-accent/10 text-accent text-xs font-bold flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <span className="text-sm text-dark/80">{text}</span>
                </li>
              ))}
            </ol>

            <div className="border-t border-border pt-4">
              <form onSubmit={handleLinkedInSubmit} className="space-y-4">
                <label
                  className={`flex flex-col items-center justify-center gap-2 w-full py-8 rounded-xl border-2 border-dashed cursor-pointer transition-all ${
                    selectedFile
                      ? 'border-accent/60 bg-accent/5'
                      : 'border-border hover:border-accent/40 hover:bg-accent/5'
                  }`}
                >
                  <input
                    type="file"
                    accept=".pdf"
                    className="sr-only"
                    onChange={(e) => { setSelectedFile(e.target.files?.[0] ?? null); setError(null); }}
                    disabled={submitting}
                  />
                  <Icon
                    name={selectedFile ? 'CheckCircle2' : 'Upload'}
                    size={28}
                    strokeWidth={1.5}
                    className={selectedFile ? 'text-accent' : 'text-muted'}
                  />
                  <div className="text-center">
                    <p className="text-sm font-semibold text-dark">
                      {selectedFile ? selectedFile.name : 'Clique para selecionar o PDF'}
                    </p>
                    <p className="text-xs text-muted mt-0.5">Apenas arquivos .pdf</p>
                  </div>
                </label>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={submitting}
                  disabled={submitting || !selectedFile}
                  className="w-full"
                >
                  <Icon name="Upload" size={15} strokeWidth={2.5} />
                  Importar PDF do LinkedIn
                </Button>
              </form>
            </div>
          </div>
        </Card>
      )}

      {/* ── Tab: De um currículo ──────────────────────────────────────────── */}
      {activeTab === 'resume' && (
        <Card hoverable={false}>
          <div className="space-y-5">
            <div>
              <p className="font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                Importar a partir de currículo
              </p>
              <p className="text-sm text-muted mt-1">
                As informações do currículo selecionado serão usadas como base do seu perfil LinkedIn para análise.
              </p>
            </div>

            {loadingResumes && <LoadingSpinner message="Carregando currículos..." />}

            {!loadingResumes && resumes.length === 0 && (
              <div className="text-center py-8">
                <div className="w-12 h-12 rounded-2xl bg-surface-muted flex items-center justify-center mx-auto mb-3">
                  <Icon name="FileText" size={22} strokeWidth={1.5} className="text-muted" />
                </div>
                <p className="text-sm font-semibold text-dark">Nenhum currículo cadastrado</p>
                <p className="text-xs text-muted mt-1">Cadastre um currículo para usar esta opção.</p>
                <Link href="/dashboard/curriculos" className="mt-4 inline-block">
                  <Button variant="secondary" size="sm">Ir para currículos</Button>
                </Link>
              </div>
            )}

            {!loadingResumes && resumes.length > 0 && (
              <div className="space-y-2">
                {resumes.map((resume) => (
                  <button
                    key={resume.id}
                    onClick={() => handleResumeImport(resume.id)}
                    disabled={submitting}
                    className="w-full flex items-center gap-4 px-4 py-3.5 rounded-xl border border-border bg-surface hover:border-accent/40 hover:bg-accent/5 transition-all text-left disabled:opacity-60 disabled:cursor-not-allowed group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent/20 transition-colors">
                      <Icon name="FileText" size={18} strokeWidth={2} className="text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-dark truncate">{resume.name || 'Sem nome'}</p>
                      <p className="text-xs text-muted mt-0.5" suppressHydrationWarning>
                        Atualizado em {new Date(resume.updatedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <Icon name="ArrowRight" size={16} strokeWidth={2} className="text-muted group-hover:text-accent transition-colors shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
