'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { Modal } from '@/components/shared/Modal';
import { FileUpload } from '@/components/shared/FileUpload';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { useCandidates } from '@/hooks/useCandidates';
import {
  createMyCandidateFromForm,
  getCandidateResumeVariants,
  getMatchResume,
} from '@/lib/api';
import { getSafeErrorMessage } from '@/lib/error-messages';
import { extractTextFromPDF } from '@/lib/pdf-extractor';
import { parseResumeText } from '@/lib/resume-parser';
import { generateCvPdf } from '@/lib/generateCvPdf';
import { Candidate, ResumeVariantSummary } from '@/lib/types';

type TabType = 'pdf' | 'text' | 'linkedin';
type Step = 1 | 2;
type SortOrder = 'newest' | 'oldest' | 'score';

interface VariantWithContext extends ResumeVariantSummary {
  candidateName: string;
}

function scoreColor(score: number): string {
  if (score >= 75) return 'bg-sage/10 text-sage border-sage/20';
  if (score >= 50) return 'bg-amber-100 text-amber-700 border-amber-200';
  return 'bg-coral/10 text-coral border-coral/20';
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function CandidatosPage() {
  const { candidates, loading, error, fetchAll, remove } = useCandidates();

  const [variants, setVariants] = useState<VariantWithContext[]>([]);
  const [variantsLoading, setVariantsLoading] = useState(false);
  const [variantsError, setVariantsError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [filterProfile, setFilterProfile] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [tab, setTab] = useState<TabType>('pdf');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [cvText, setCvText] = useState('');
  const [linkedInUrl, setLinkedInUrl] = useState('');
  const [label, setLabel] = useState('');

  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Candidate | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (candidates.length === 0) return;
    const fetchVariants = async () => {
      setVariantsLoading(true);
      setVariantsError(null);
      const settled = await Promise.allSettled(
        candidates
          .filter((c) => c.id)
          .map(async (c) => {
            const list = await getCandidateResumeVariants(c.id!);
            return list.map((v) => ({ ...v, candidateName: c.personalInfo.name || 'Sem nome' }));
          }),
      );
      const all: VariantWithContext[] = [];
      const errors: string[] = [];
      for (const result of settled) {
        if (result.status === 'fulfilled') {
          all.push(...result.value);
        } else {
          errors.push(result.reason instanceof Error ? result.reason.message : String(result.reason));
        }
      }
      if (errors.length > 0 && all.length === 0) {
        setVariantsError(errors[0]);
      }
      setVariants(all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      setVariantsLoading(false);
    };
    fetchVariants();
  }, [candidates]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const openModal = () => {
    setModalOpen(true);
    setStep(1);
    setTab('pdf');
    setSelectedFile(null);
    setCvText('');
    setLinkedInUrl('');
    setLabel('');
    setExtractError(null);
    setSaveError(null);
    setPreview(null);
  };

  const closeModal = () => {
    setModalOpen(false);
  };

  const handleExtract = async () => {
    setExtracting(true);
    setExtractError(null);
    try {
      let text: string;
      if (tab === 'pdf' || tab === 'linkedin') {
        text = await extractTextFromPDF(selectedFile!);
      } else {
        text = cvText;
      }
      const parsed = parseResumeText(text);
      if (tab === 'linkedin' && linkedInUrl.trim()) {
        parsed.personalInfo.linkedin = linkedInUrl.trim();
      }
      setPreview(parsed);
      setStep(2);
    } catch (err) {
      setExtractError(getSafeErrorMessage(err, 'Não foi possível ler o arquivo.'));
    } finally {
      setExtracting(false);
    }
  };

  const handleSave = async () => {
    if (!preview) return;
    setSaving(true);
    setSaveError(null);
    try {
      await createMyCandidateFromForm(
        {
          personalInfo: preview.personalInfo,
          summary: preview.summary,
          skills: preview.skills,
          experiences: preview.experiences,
          education: preview.education,
          certifications: preview.certifications,
          awards: preview.awards,
          languages: preview.languages,
          projects: preview.projects,
        },
        label.trim() || undefined,
      );
      closeModal();
      await fetchAll();
      showToast('success', 'Currículo adicionado com sucesso!');
    } catch (err) {
      setSaveError(getSafeErrorMessage(err, 'Não foi possível salvar o candidato.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Excluir o currículo "${name}"? Esta ação não pode ser desfeita.`)) return;
    await remove(id);
    showToast('success', 'Currículo excluído.');
  };

  const handleDownloadPdf = async (matchId: string) => {
    setDownloadingId(matchId);
    try {
      const variant = await getMatchResume(matchId);
      generateCvPdf(variant);
    } catch {
      showToast('error', 'Erro ao gerar o PDF. Tente novamente.');
    } finally {
      setDownloadingId(null);
    }
  };

  const extractDisabled = extracting || (
    tab === 'pdf' ? !selectedFile :
    tab === 'text' ? !cvText.trim() :
    !selectedFile
  );

  return (
    <div className="space-y-10">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-6 py-4 rounded-xl shadow-lg font-semibold text-white animate-fade-up ${
            toast.type === 'success' ? 'bg-sage' : 'bg-coral'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold leading-tight" style={{ background: 'linear-gradient(135deg, #6b4fff 0%, #7b35b0 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Meus Currículos</h1>
          <p className="text-dark/50 mt-1">Gerencie seus currículos cadastrados</p>
        </div>
        <Button variant="primary" size="md" onClick={openModal}>
          + Adicionar Currículo
        </Button>
      </div>

      {error && (
        <div className="bg-coral/10 border border-coral/30 rounded-xl p-4 text-coral font-semibold text-sm">
          {error}
        </div>
      )}

      {loading && <LoadingSpinner message="Carregando currículos..." />}

      {/* ── Seção A: Currículos Base ── */}
      {!loading && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-dark">Currículos Base</h2>
            <span className="text-xs bg-sky/10 text-sky font-semibold px-2.5 py-0.5 rounded-full border border-sky/20">
              Perfis cadastrados
            </span>
          </div>

          {candidates.length === 0 ? (
            <Card hoverable={false} className="text-center py-14">
              <p className="text-4xl mb-3">📄</p>
              <p className="text-lg font-serif font-bold text-dark mb-1">Nenhum currículo cadastrado</p>
              <p className="text-dark/50 mb-5 text-sm">
                Adicione seu currículo para começar as análises de compatibilidade.
              </p>
              <Button variant="primary" size="md" onClick={openModal}>
                Adicionar Currículo
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {candidates.map((c) => (
                <Card key={c.id} hoverable className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-coral/10 rounded-full flex items-center justify-center font-bold text-coral text-lg shrink-0">
                      {c.personalInfo.name?.charAt(0)?.toUpperCase() ?? '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-dark truncate">
                          {c.personalInfo.name || 'Sem nome'}
                        </p>
                        {c.label && (
                          <span className="shrink-0 text-xs bg-amber-100 text-amber-700 font-semibold px-2 py-0.5 rounded-full">
                            {c.label}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-dark/50 truncate">{c.personalInfo.email || '—'}</p>
                    </div>
                  </div>

                  <div className="space-y-1 text-sm text-dark/60">
                    {c.personalInfo.location && <p>📍 {c.personalInfo.location}</p>}
                    <p>🛠 {c.skills.technical.length} skills técnicas</p>
                    <p>💼 {c.experiences.length} experiência(s)</p>
                  </div>

                  {c.skills.technical.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {c.skills.technical.slice(0, 4).map((s) => (
                        <span
                          key={s}
                          className="bg-sky/10 text-sky text-xs px-2 py-0.5 rounded-full font-semibold"
                        >
                          {s}
                        </span>
                      ))}
                      {c.skills.technical.length > 4 && (
                        <span className="text-xs text-dark/40">+{c.skills.technical.length - 4}</span>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2 border-t border-border">
                    <Link href={`/dashboard/match?candidateId=${c.id}`} className="flex-1">
                      <Button variant="primary" size="sm" className="w-full">
                        Analisar vaga
                      </Button>
                    </Link>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleDelete(c.id!, c.personalInfo.name || 'candidato')}
                      className="text-coral border-coral/30 hover:border-coral"
                    >
                      Excluir
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── Divisor ── */}
      {!loading && candidates.length > 0 && (
        <div className="border-t border-border" />
      )}

      {/* ── Seção B: Currículos Personalizados ── */}
      {!loading && candidates.length > 0 && (
        <section className="space-y-4">
          {/* Header */}
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-dark">Currículos Personalizados</h2>
            <span className="text-xs bg-coral/10 text-coral font-semibold px-2.5 py-0.5 rounded-full border border-coral/20">
              Gerados por IA para cada vaga
            </span>
          </div>
          <p className="text-sm text-dark/50 -mt-2">
            Versões do seu currículo otimizadas automaticamente para vagas específicas.
            O PDF é gerado diretamente no navegador — nada é salvo como arquivo.
          </p>

          {/* Filtros */}
          {!variantsLoading && variants.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {/* Filtro por perfil */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-dark/50 whitespace-nowrap">Perfil</label>
                <select
                  value={filterProfile}
                  onChange={(e) => setFilterProfile(e.target.value)}
                  className="text-sm border border-border rounded-lg px-2.5 py-1.5 text-dark bg-white focus:outline-none focus:border-coral focus:ring-1 focus:ring-coral/20"
                >
                  <option value="all">Todos</option>
                  {Array.from(new Set(variants.map((v) => v.candidateName))).map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>

              {/* Ordenação */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-dark/50 whitespace-nowrap">Ordenar</label>
                <div className="flex gap-1 bg-light p-1 rounded-lg border border-border">
                  {([
                    { value: 'newest', label: 'Mais recente' },
                    { value: 'oldest', label: 'Mais antigo' },
                    { value: 'score',  label: 'Maior score' },
                  ] as { value: SortOrder; label: string }[]).map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setSortOrder(opt.value)}
                      className={`text-xs px-2.5 py-1 rounded-md font-semibold transition-all ${
                        sortOrder === opt.value
                          ? 'bg-white shadow-sm text-coral'
                          : 'text-dark/50 hover:text-dark'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Contagem */}
              <span className="text-xs text-dark/40 ml-auto">
                {(() => {
                  const filtered = variants.filter(
                    (v) => filterProfile === 'all' || v.candidateName === filterProfile,
                  );
                  return `${filtered.length} de ${variants.length}`;
                })()}
              </span>
            </div>
          )}

          {variantsLoading && (
            <LoadingSpinner message="Carregando currículos personalizados..." />
          )}

          {!variantsLoading && variantsError && (
            <div className="bg-coral/10 border border-coral/30 rounded-xl p-4 text-coral font-semibold text-sm">
              {variantsError}
            </div>
          )}

          {!variantsLoading && variants.length === 0 && (
            <Card hoverable={false} className="text-center py-12">
              <p className="text-4xl mb-3">✨</p>
              <p className="text-base font-bold text-dark mb-1">Nenhum currículo personalizado ainda</p>
              <p className="text-dark/50 text-sm mb-4">
                Analise uma vaga e use o CV Builder para gerar um currículo otimizado.
              </p>
              <Link href="/dashboard/historico">
                <Button variant="secondary" size="sm">
                  Ver histórico de vagas
                </Button>
              </Link>
            </Card>
          )}

          {!variantsLoading && variants.length > 0 && (() => {
            const filtered = variants
              .filter((v) => filterProfile === 'all' || v.candidateName === filterProfile)
              .sort((a, b) => {
                if (sortOrder === 'newest') return b.updatedAt.localeCompare(a.updatedAt);
                if (sortOrder === 'oldest') return a.updatedAt.localeCompare(b.updatedAt);
                return b.overallScore - a.overallScore;
              });

            if (filtered.length === 0) {
              return (
                <Card hoverable={false} className="text-center py-10">
                  <p className="text-dark/50 text-sm">Nenhum currículo para este perfil.</p>
                  <button
                    onClick={() => setFilterProfile('all')}
                    className="mt-2 text-xs text-coral font-semibold hover:underline"
                  >
                    Limpar filtro
                  </button>
                </Card>
              );
            }

            return (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filtered.map((v) => (
                <Card key={v.variantId} hoverable className="flex flex-col gap-4">
                  {/* Job info */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-dark truncate">
                        {v.jobTitle || 'Vaga sem título'}
                      </p>
                      <p className="text-sm text-dark/50 truncate">
                        {v.companyName || 'Empresa não informada'}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs bg-light text-dark/50 font-medium px-2 py-0.5 rounded-full border border-border">
                      {v.candidateName}
                    </span>
                  </div>

                  {/* Scores */}
                  <div className="flex gap-2">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full border ${scoreColor(v.overallScore)}`}
                    >
                      Aderência {v.overallScore}%
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full border ${scoreColor(v.atsScore)}`}
                    >
                      ATS {v.atsScore}%
                    </span>
                  </div>

                  {/* Date */}
                  <p className="text-xs text-dark/40" suppressHydrationWarning>Atualizado em {formatDate(v.updatedAt)}</p>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2 border-t border-border">
                    <Link
                      href={`/dashboard/historico/${v.matchId}/cv-builder`}
                      className="flex-1"
                    >
                      <Button variant="secondary" size="sm" className="w-full">
                        ✏️ Editar
                      </Button>
                    </Link>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleDownloadPdf(v.matchId)}
                      isLoading={downloadingId === v.matchId}
                      className="flex-1"
                    >
                      📄 Baixar PDF
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
            );
          })()}
        </section>
      )}

      {/* ── Modal: Adicionar Currículo ── */}
      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={step === 1 ? 'Adicionar Currículo' : 'Confirmar Dados'}
        size="lg"
      >
        {step === 1 && (
          <div className="space-y-6">
            <div className="flex gap-2 bg-light p-1 rounded-xl">
              <button
                onClick={() => setTab('pdf')}
                className={`flex-1 py-2.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  tab === 'pdf' ? 'bg-white shadow-sm text-coral' : 'text-dark/50 hover:text-dark/70'
                }`}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="12" y1="18" x2="12" y2="12"/>
                  <line x1="9" y1="15" x2="15" y2="15"/>
                </svg>
                Upload PDF
              </button>
              <button
                onClick={() => setTab('text')}
                className={`flex-1 py-2.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  tab === 'text' ? 'bg-white shadow-sm text-coral' : 'text-dark/50 hover:text-dark/70'
                }`}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="17" y1="10" x2="3" y2="10"/>
                  <line x1="21" y1="6" x2="3" y2="6"/>
                  <line x1="21" y1="14" x2="3" y2="14"/>
                  <line x1="17" y1="18" x2="3" y2="18"/>
                </svg>
                Colar Texto
              </button>
              <button
                onClick={() => setTab('linkedin')}
                className={`flex-1 py-2.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  tab === 'linkedin' ? 'bg-white shadow-sm text-coral' : 'text-dark/50 hover:text-dark/70'
                }`}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
                Otimizar Linkedin
              </button>
            </div>

            {tab === 'pdf' && (
              <FileUpload label="Currículo em PDF" onFileSelect={(f) => setSelectedFile(f)} />
            )}

            {tab === 'text' && (
              <div>
                <label className="block font-semibold text-dark mb-2">Texto do Currículo</label>
                <textarea
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                  placeholder="Cole o texto completo do currículo aqui..."
                  className="w-full border border-border rounded-xl p-3 focus:outline-none min-h-48 font-sans text-dark resize-none"
                />
              </div>
            )}

            {tab === 'linkedin' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-sky/20 bg-sky/5 px-4 py-4">
                  <p className="text-sm font-semibold text-dark mb-2">
                    Use o PDF exportado do seu perfil para criar um primeiro rascunho editável antes da revisão final.
                  </p>
                  <div className="space-y-2 text-sm text-dark/70">
                    <p>1. Abra seu perfil no LinkedIn</p>
                    <p>2. Clique em &quot;Mais&quot; e depois em &quot;Salvar como PDF&quot;</p>
                    <p>3. Faça o upload aqui, revise o rascunho e só então salve</p>
                  </div>
                </div>

                <FileUpload
                  label="PDF exportado do LinkedIn"
                  hint="Exportado do LinkedIn · máximo 5MB"
                  onFileSelect={(f) => setSelectedFile(f)}
                />

                <div>
                  <label className="block font-semibold text-dark mb-2">
                    Link do perfil LinkedIn <span className="text-dark/40 font-normal">(opcional)</span>
                  </label>
                  <input
                    type="url"
                    value={linkedInUrl}
                    onChange={(e) => { setLinkedInUrl(e.target.value); setExtractError(null); }}
                    placeholder="https://www.linkedin.com/in/seu-perfil"
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm text-dark focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"
                  />
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Nome, experiências e formação costumam entrar bem. Resumo, bullets e datas merecem uma revisão rápida antes de salvar.
                </div>
              </div>
            )}

            <div>
              <label className="block font-semibold text-dark mb-1 text-sm">
                Nome do currículo{' '}
                <span className="text-dark/40 font-normal">(opcional)</span>
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder='Ex: "Principal", "Tech Lead", "Versão inglês"'
                maxLength={100}
                className="w-full border border-border rounded-xl px-3 py-2 text-sm text-dark focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"
              />
            </div>

            {extractError && (
              <p className="text-coral text-sm font-semibold">{extractError}</p>
            )}

            <div className="flex gap-3">
              <Button variant="secondary" size="md" onClick={closeModal} className="flex-1">
                Cancelar
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleExtract}
                disabled={extractDisabled}
                isLoading={extracting}
                className="flex-1"
              >
                {tab === 'linkedin' ? 'Criar rascunho do LinkedIn' : 'Extrair Dados'}
              </Button>
            </div>
          </div>
        )}

        {step === 2 && preview && (
          <div className="space-y-6">
            <div className="bg-light rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-coral/10 rounded-full flex items-center justify-center font-bold text-coral text-lg">
                  {preview.personalInfo.name?.charAt(0)?.toUpperCase() ?? '?'}
                </div>
                <div>
                  <p className="font-bold text-dark">
                    {preview.personalInfo.name || 'Nome não encontrado'}
                  </p>
                  <p className="text-sm text-dark/50">{preview.personalInfo.email || '—'}</p>
                </div>
              </div>

              {preview.summary && (
                <p className="text-sm text-dark/70 italic line-clamp-3">{preview.summary}</p>
              )}

              <div className="flex gap-4 text-sm text-dark/60">
                <span>Skills: {preview.skills.technical.length} competências</span>
                <span>Experiências: {preview.experiences.length}</span>
                <span>🎓 {preview.education.length} educação</span>
              </div>

              {tab === 'linkedin' && (
                <div className="rounded-xl border border-sky/20 bg-sky/5 px-3 py-2 text-sm text-sky">
                  Esse rascunho veio do PDF do LinkedIn. Vale revisar resumo, descrições e datas antes de salvar.
                </div>
              )}

              {preview.skills.technical.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {preview.skills.technical.slice(0, 6).map((s) => (
                    <span
                      key={s}
                      className="bg-sky/10 text-sky text-xs px-2 py-0.5 rounded-full font-semibold"
                    >
                      {s}
                    </span>
                  ))}
                  {preview.skills.technical.length > 6 && (
                    <span className="text-xs text-dark/40">
                      +{preview.skills.technical.length - 6}
                    </span>
                  )}
                </div>
              )}
            </div>

            {saveError && <p className="text-coral text-sm font-semibold">{saveError}</p>}

            <div className="flex gap-3">
              <Button variant="secondary" size="md" onClick={() => setStep(1)} className="flex-1">
                Voltar
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleSave}
                isLoading={saving}
                className="flex-1"
              >
                Revisar e salvar rascunho
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
