'use client';

import { useEffect, useState, KeyboardEvent, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Icon } from '@/components/shared/Icon';
import { UpgradeModal } from '@/components/shared/UpgradeModal';
import { ProGate } from '@/components/shared/ProGate';
import { usePlan } from '@/hooks/usePlan';
import { getHttpErrorMessage, getSafeErrorMessage } from '@/lib/error-messages';
import { getLinkedInAnalysis, getLinkedInSnapshot, importLinkedInFromText, reevaluateLinkedInProfile } from '@/lib/api';
import { LinkedInAnalysisResponse, LinkedInSnapshotResponse, PlanLimitError } from '@/lib/types';

// ── Helpers ───────────────────────────────────────────────────────────────────

async function callImproveAPI(type: string, content: string, context: string): Promise<string> {
  const res = await fetch('/api/ai/improve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, content, context }),
  });
  if (!res.ok) {
    throw new Error(
      getHttpErrorMessage(res.status, 'Não foi possível melhorar este trecho com IA agora.'),
    );
  }
  const data = await res.json();
  return data.result as string;
}

function buildContext(
  r: LinkedInAnalysisResponse['result'],
  extra?: { role?: string; company?: string },
): string {
  const lines: string[] = [];
  if (r.targetRoleSignal) lines.push(`Cargo-alvo detectado: ${r.targetRoleSignal}`);
  if (extra?.role)         lines.push(`Cargo da experiência: ${extra.role}`);
  if (extra?.company)      lines.push(`Empresa: ${extra.company}`);
  if (r.keywordGaps?.length)
    lines.push(`Keywords ausentes no perfil: ${r.keywordGaps.slice(0, 10).join(', ')}`);
  if (r.priorityActions?.length)
    lines.push(`Prioridades de melhoria: ${r.priorityActions.slice(0, 3).join(' | ')}`);
  if (r.senioritySignals?.length)
    lines.push(`Sinais de senioridade já presentes: ${r.senioritySignals.slice(0, 3).join(' | ')}`);
  return lines.join('\n');
}

// ── Sub-components ────────────────────────────────────────────────────────────

type BadgeStatus = 'forte' | 'ok' | 'ajuste' | 'vazio';

function StatusBadge({ status }: { status: BadgeStatus }) {
  const config: Record<BadgeStatus, { label: string; className: string }> = {
    forte: { label: 'forte', className: 'bg-success/10 text-success border-success/20' },
    ok: { label: 'ok', className: 'bg-accent/10 text-accent border-accent/20' },
    ajuste: { label: 'precisa ajuste', className: 'bg-warning/10 text-warning border-warning/20' },
    vazio: { label: 'vazio', className: 'bg-danger/10 text-danger border-danger/20' },
  };
  const { label, className } = config[status];
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${className} leading-none`}>
      {label}
    </span>
  );
}

function SectionStep({ step, title, hint, badge }: { step: number; title: string; hint?: string; badge?: ReactNode }) {
  return (
    <div className="flex items-start gap-3 mb-3">
      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-accent text-white text-xs font-bold flex items-center justify-center mt-0.5">
        {step}
      </div>
      <div>
        <div className="flex items-center gap-2">
          <p className="text-sm font-bold text-dark">{title}</p>
          {badge}
        </div>
        {hint && <p className="text-xs text-muted mt-0.5">{hint}</p>}
      </div>
    </div>
  );
}

function CharCount({ value, max }: { value: string; max: number }) {
  const over = value.length > max;
  return (
    <p className={`text-xs text-right mt-1 ${over ? 'text-danger font-bold' : 'text-muted'}`}>
      {value.length}/{max}
    </p>
  );
}

function AIButton({
  onClick,
  loading,
  disabled,
  label = 'Melhorar com IA',
}: {
  onClick: () => void;
  loading: boolean;
  disabled: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-accent/10 text-accent border border-accent/20 hover:bg-accent/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
    >
      <Icon name={loading ? 'Loader2' : 'Sparkles'} size={11} strokeWidth={2.5} className={loading ? 'animate-spin' : ''} />
      {loading ? 'Melhorando...' : label}
    </button>
  );
}

function KeywordPill({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-xs font-semibold px-2 py-0.5 rounded-full bg-warning/10 text-warning border border-warning/20 hover:bg-warning/20 transition-colors"
    >
      + {label}
    </button>
  );
}

function SkillTagInput({
  skills, onChange, disabled,
}: { skills: string[]; onChange: (s: string[]) => void; disabled: boolean }) {
  const [input, setInput] = useState('');

  const add = () => {
    const t = input.trim();
    if (t && !skills.includes(t)) onChange([...skills, t]);
    setInput('');
  };

  const remove = (i: number) => onChange(skills.filter((_, idx) => idx !== i));

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
    if (e.key === 'Backspace' && !input && skills.length) remove(skills.length - 1);
  };

  return (
    <div className="flex flex-wrap gap-2 items-center p-3 rounded-xl border border-border bg-surface min-h-[48px] focus-within:ring-2 focus-within:ring-accent/40 transition-all hover:border-border-hover">
      {skills.map((s, i) => (
        <span key={i} className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent/10 text-accent text-xs font-semibold border border-accent/20">
          {s}
          {!disabled && (
            <button type="button" onClick={() => remove(i)} className="text-accent/50 hover:text-danger transition-colors leading-none ml-0.5 text-sm">
              ×
            </button>
          )}
        </span>
      ))}
      {!disabled && (
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          onBlur={() => input.trim() && add()}
          placeholder={skills.length === 0 ? 'Java, Spring Boot, AWS... (Enter para adicionar)' : 'Adicionar...'}
          className="flex-1 min-w-24 text-sm outline-none bg-transparent text-dark placeholder:text-muted/60"
        />
      )}
    </div>
  );
}

interface ExpItem { company: string; role: string; text: string; }

function ExperienceBlock({
  exp, onChangeText, onChangeHeader, onRemove, onImprove, disabled, improving,
}: {
  exp: ExpItem;
  index: number;
  onChangeText: (t: string) => void;
  onChangeHeader: (field: 'company' | 'role', v: string) => void;
  onRemove: () => void;
  onImprove?: () => void;
  disabled: boolean;
  improving?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 bg-surface-muted border-b border-border">
        <Icon name="Briefcase" size={12} strokeWidth={2.5} className="text-accent flex-shrink-0" />
        <input
          value={exp.role}
          onChange={e => onChangeHeader('role', e.target.value)}
          disabled={disabled}
          placeholder="Cargo / Título"
          className="flex-1 min-w-0 text-xs font-bold text-dark bg-transparent outline-none placeholder:text-muted/50"
        />
        <input
          value={exp.company}
          onChange={e => onChangeHeader('company', e.target.value)}
          disabled={disabled}
          placeholder="Empresa"
          className="text-[11px] text-muted bg-transparent outline-none placeholder:text-muted/40 w-28 text-right"
        />
        {onImprove && !disabled && (
          <button
            type="button"
            onClick={onImprove}
            disabled={improving || disabled}
            title="Melhorar bullets com IA"
            className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent/10 text-accent hover:bg-accent/20 transition-colors disabled:opacity-40 flex-shrink-0"
          >
            <Icon name={improving ? 'Loader2' : 'Sparkles'} size={10} strokeWidth={2.5} className={improving ? 'animate-spin' : ''} />
            {improving ? '...' : 'IA'}
          </button>
        )}
        {!disabled && (
          <button type="button" onClick={onRemove} className="text-muted hover:text-danger transition-colors ml-1 flex-shrink-0" title="Remover experiência">
            <Icon name="X" size={12} strokeWidth={2.5} />
          </button>
        )}
      </div>
      <textarea
        value={exp.text}
        onChange={e => onChangeText(e.target.value)}
        rows={4}
        disabled={disabled || improving}
        className="w-full px-4 py-3 bg-surface text-dark text-sm placeholder:text-muted/60 focus:outline-none resize-y focus:ring-2 focus:ring-accent/40 transition-all disabled:opacity-60"
        placeholder="Um bullet por linha — verbo de ação + escopo + resultado"
      />
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function LinkedInMelhorarPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromId = searchParams.get('from');
  const { plan, loading: planLoading } = usePlan();

  const [analysis, setAnalysis] = useState<LinkedInAnalysisResponse | null>(null);
  const [snapshot, setSnapshot] = useState<LinkedInSnapshotResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [showRawText, setShowRawText] = useState(false);

  const [headline, setHeadline] = useState('');
  const [sobre, setSobre] = useState('');
  const [experiencias, setExperiencias] = useState<ExpItem[]>([]);
  const [competencias, setCompetencias] = useState<string[]>([]);

  // AI improvement states
  const [improvingHeadline, setImprovingHeadline] = useState(false);
  const [improvingAbout, setImprovingAbout] = useState(false);
  const [improvingExpIdx, setImprovingExpIdx] = useState<number | null>(null);
  const [improvingAll, setImprovingAll] = useState(false);

  const isAnyImproving = improvingHeadline || improvingAbout || improvingExpIdx !== null || improvingAll;

  useEffect(() => {
    if (!fromId) {
      setError('Nenhuma análise de origem informada.');
      setLoading(false);
      return;
    }

    Promise.allSettled([
      getLinkedInAnalysis(fromId),
      getLinkedInSnapshot(),
    ]).then(([analysisRes, snapRes]) => {
      if (analysisRes.status === 'fulfilled') {
        const a = analysisRes.value;
        setAnalysis(a);
        setHeadline(a.result.rewrittenHeadline ?? '');
        setSobre(a.result.rewrittenAbout ?? '');

        if (a.result.experienceBreakdown?.length) {
          setExperiencias(a.result.experienceBreakdown.map(exp => ({
            company: exp.company,
            role: exp.role,
            text: exp.rewrittenSummary ?? '',
          })));
        } else if (a.result.rewrittenExperienceBullets?.length) {
          setExperiencias([{
            company: '',
            role: 'Experiência mais recente',
            text: a.result.rewrittenExperienceBullets.join('\n'),
          }]);
        }

        setCompetencias(a.result.recommendedSkills ?? []);
      } else {
        setError('Erro ao carregar análise.');
      }
      if (snapRes.status === 'fulfilled') setSnapshot(snapRes.value);
    }).finally(() => setLoading(false));
  }, [fromId]);

  // ── AI improve handlers ──────────────────────────────────────────────────────

  async function handleImproveHeadline() {
    if (!headline.trim() || !analysis) return;
    setImprovingHeadline(true);
    setError(null);
    try {
      const result = await callImproveAPI('headline', headline, buildContext(analysis.result));
      setHeadline(result.slice(0, 220));
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível melhorar o headline agora.'));
    } finally {
      setImprovingHeadline(false);
    }
  }

  async function handleImproveAbout() {
    if (!sobre.trim() || !analysis) return;
    setImprovingAbout(true);
    setError(null);
    try {
      const result = await callImproveAPI('about', sobre, buildContext(analysis.result));
      setSobre(result);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível melhorar a seção Sobre agora.'));
    } finally {
      setImprovingAbout(false);
    }
  }

  async function handleImproveExp(idx: number) {
    const exp = experiencias[idx];
    if (!exp?.text.trim() || !analysis) return;
    setImprovingExpIdx(idx);
    setError(null);
    try {
      const result = await callImproveAPI(
        'experience',
        exp.text,
        buildContext(analysis.result, { role: exp.role, company: exp.company }),
      );
      setExperiencias(prev => prev.map((e, i) => i === idx ? { ...e, text: result } : e));
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível melhorar esta experiência agora.'));
    } finally {
      setImprovingExpIdx(null);
    }
  }

  async function handleImproveAll() {
    if (!analysis) return;
    setImprovingAll(true);
    setError(null);
    try {
      const tasks: Promise<string>[] = [];

      const hasHeadline = headline.trim().length > 0;
      const hasSobre = sobre.trim().length > 0;
      const expIdxs = experiencias.map((e, i) => e.text.trim() ? i : -1).filter(i => i >= 0);

      const baseCtx = buildContext(analysis.result);
      if (hasHeadline) tasks.push(callImproveAPI('headline', headline, baseCtx));
      if (hasSobre) tasks.push(callImproveAPI('about', sobre, baseCtx));
      for (const i of expIdxs) {
        tasks.push(callImproveAPI(
          'experience',
          experiencias[i].text,
          buildContext(analysis.result, { role: experiencias[i].role, company: experiencias[i].company }),
        ));
      }

      const results = await Promise.allSettled(tasks);
      let cursor = 0;
      const failed: string[] = [];

      if (hasHeadline) {
        const r = results[cursor++];
        if (r.status === 'fulfilled') setHeadline(r.value.slice(0, 220));
        else failed.push('headline');
      }
      if (hasSobre) {
        const r = results[cursor++];
        if (r.status === 'fulfilled') setSobre(r.value);
        else failed.push('sobre');
      }
      for (const i of expIdxs) {
        const r = results[cursor++];
        if (r.status === 'fulfilled') {
          const improved = r.value;
          setExperiencias(prev => prev.map((e, idx) => idx === i ? { ...e, text: improved } : e));
        } else {
          failed.push(`experiência ${i + 1}`);
        }
      }

      if (failed.length > 0) {
        setError(`Falha ao melhorar: ${failed.join(', ')}. O restante foi atualizado.`);
      }
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível melhorar o perfil com IA agora.'));
    } finally {
      setImprovingAll(false);
    }
  }

  // ── Assemble + submit ────────────────────────────────────────────────────────

  function assembleProfileText(): string {
    const parts: string[] = [];
    if (headline.trim()) parts.push(`HEADLINE\n${headline.trim()}`);
    if (sobre.trim()) parts.push(`SOBRE\n${sobre.trim()}`);

    const withContent = experiencias.filter(e => e.text.trim());
    if (withContent.length > 0) {
      const expText = withContent.map(e => {
        const header = [e.company, e.role].filter(Boolean).join(' | ');
        const bullets = e.text.split('\n').map(l => l.trim()).filter(Boolean);
        return `${header}\n${bullets.map(b => `• ${b.replace(/^•\s*/, '')}`).join('\n')}`;
      }).join('\n\n');
      parts.push(`EXPERIÊNCIAS\n${expText}`);
    }

    if (competencias.length > 0) {
      parts.push(`COMPETÊNCIAS\n${competencias.join(', ')}`);
    }

    return parts.join('\n\n');
  }

  async function handleSubmit() {
    const text = assembleProfileText();
    if (!text.trim()) {
      setError('Preencha ao menos uma seção antes de reavaliar.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await importLinkedInFromText(text);
      const result = await reevaluateLinkedInProfile();
      router.push(`/dashboard/linkedin/${result.id}`);
    } catch (err) {
      if (err instanceof PlanLimitError) {
        setShowUpgrade(true);
      } else {
        setError(getSafeErrorMessage(err, 'Não foi possível reavaliar o perfil agora.'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────────

  if (loading || planLoading) return <LoadingSpinner message="Carregando..." />;
  if (plan === 'free') return (
    <ProGate
      feature="Otimizar LinkedIn"
      description="Importe seu perfil, analise gaps e receba sugestões de melhoria personalizadas com IA."
    />
  );

  if (error && !analysis) {
    return (
      <div className="space-y-4">
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold text-sm">{error}</div>
        <Link href="/dashboard/linkedin">
          <Button variant="secondary" size="sm">
            <Icon name="ArrowLeft" size={14} strokeWidth={2.5} />
            Voltar
          </Button>
        </Link>
      </div>
    );
  }

  const r = analysis!.result;
  const keywordGaps = r.keywordGaps ?? [];
  const priorityActions = r.priorityActions ?? [];
  const anyDisabled = submitting || isAnyImproving;

  function headlineStatus(): BadgeStatus {
    if (!headline.trim()) return 'vazio';
    if (headline.trim().length > 100) return 'forte';
    if (headline.trim().length > 50) return 'ok';
    return 'ajuste';
  }
  function sobreStatus(): BadgeStatus {
    if (!sobre.trim()) return 'vazio';
    if (sobre.trim().length > 500) return 'forte';
    if (sobre.trim().length > 150) return 'ok';
    return 'ajuste';
  }
  function expStatus(): BadgeStatus {
    const filled = experiencias.filter(e => e.text.trim().length > 0);
    if (filled.length === 0) return 'vazio';
    const total = filled.reduce((s, e) => s + e.text.trim().length, 0);
    if (filled.length >= 2 && total > 300) return 'forte';
    if (total > 100) return 'ok';
    return 'ajuste';
  }
  function skillsStatus(): BadgeStatus {
    if (competencias.length === 0) return 'vazio';
    if (competencias.length >= 6) return 'forte';
    if (competencias.length >= 3) return 'ok';
    return 'ajuste';
  }
  function nextStep(): string | null {
    if (!headline.trim()) return 'Comece pelo Headline — cargo, senioridade e 2-3 tecnologias';
    if (headline.trim().length < 50) return 'O Headline está curto — adicione senioridade e tecnologias';
    if (!sobre.trim()) return 'Escreva a seção Sobre — fundamental para keywords e recrutadores';
    if (sobre.trim().length < 150) return 'Expanda o Sobre — busque ao menos 3 parágrafos com tecnologias e impacto';
    if (!experiencias.some(e => e.text.trim())) return 'Adicione experiências — verbo de ação + escopo + resultado por linha';
    if (competencias.length < 3) return 'Adicione pelo menos 3 competências para aumentar a descoberta por palavras-chave';
    return null;
  }
  const nextStepHint = nextStep();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="LinkedIn"
        title="Editar e reavaliar perfil"
        subtitle="Ajuste os textos sugeridos pela IA e veja o score atualizado"
        actions={
          <Link href={fromId ? `/dashboard/linkedin/${fromId}` : '/dashboard/linkedin'}>
            <Button variant="secondary" size="sm">
              <Icon name="ArrowLeft" size={14} strokeWidth={2.5} />
              Voltar
            </Button>
          </Link>
        }
      />

      {error && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger text-sm font-medium">{error}</div>
      )}

      {/* ── Melhorar tudo com IA ─────────────────────────────────────────── */}
      <Card hoverable={false} className="border-accent/25 bg-accent/5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-accent/15 flex items-center justify-center shrink-0">
              <Icon name="Sparkles" size={18} strokeWidth={2} className="text-accent" />
            </div>
            <div>
              <p className="font-bold text-dark text-sm">Melhorar tudo com IA</p>
              <p className="text-xs text-muted mt-0.5 leading-relaxed">
                Reescreve headline, sobre e todos os bullets de experiência de uma vez
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            size="md"
            onClick={handleImproveAll}
            isLoading={improvingAll}
            disabled={anyDisabled}
          >
            {!improvingAll && <Icon name="Sparkles" size={15} strokeWidth={2.5} />}
            {improvingAll ? 'Melhorando...' : 'Melhorar tudo'}
          </Button>
        </div>
      </Card>

      {snapshot?.rawText && (
        <Card hoverable={false} className="py-3">
          <button
            onClick={() => setShowRawText(v => !v)}
            className="w-full flex items-center justify-between text-sm font-semibold text-dark"
          >
            <span className="flex items-center gap-2 text-muted">
              <Icon name="FileText" size={13} strokeWidth={2.5} />
              <span className="text-dark">Perfil bruto importado</span>
              <span className="text-xs font-normal">({snapshot.rawTextLength.toLocaleString()} caracteres)</span>
            </span>
            <Icon name={showRawText ? 'ChevronUp' : 'ChevronDown'} size={13} strokeWidth={2.5} className="text-muted" />
          </button>
          {showRawText && (
            <div className="mt-3 max-h-48 overflow-y-auto rounded-xl bg-surface-muted border border-border p-3">
              <pre className="text-xs text-dark/60 whitespace-pre-wrap leading-relaxed font-mono">{snapshot.rawText}</pre>
            </div>
          )}
        </Card>
      )}

      {/* Progresso de preenchimento */}
      {(() => {
        const sections = [
          { label: 'Headline', done: headline.trim().length > 0 },
          { label: 'Sobre', done: sobre.trim().length > 0 },
          { label: 'Experiências', done: experiencias.some(e => e.text.trim().length > 0) },
          { label: 'Competências', done: competencias.length > 0 },
        ];
        const count = sections.filter(s => s.done).length;
        return (
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="flex gap-1">
                {sections.map(s => (
                  <div
                    key={s.label}
                    title={s.label}
                    className={`h-1 w-12 rounded-full transition-colors duration-300 ${s.done ? 'bg-accent' : 'bg-border'}`}
                  />
                ))}
              </div>
              <p className="text-xs text-muted">
                <span className={count === 4 ? 'text-success font-semibold' : ''}>{count}/4</span> seções preenchidas
              </p>
            </div>
            {nextStepHint && (
              <div className="flex items-center gap-2 text-xs text-muted">
                <Icon name="ArrowRight" size={11} strokeWidth={2.5} className="text-accent shrink-0" />
                <span><strong className="text-dark">Próximo passo:</strong> {nextStepHint}</span>
              </div>
            )}
            {!nextStepHint && (
              <div className="flex items-center gap-2 text-xs text-success">
                <Icon name="CheckCircle2" size={11} strokeWidth={2.5} className="shrink-0" />
                <span>Tudo preenchido — use &quot;Melhorar tudo com IA&quot; para otimizar os textos</span>
              </div>
            )}
          </div>
        );
      })()}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── Sidebar — first in DOM so it renders above editor on mobile ──── */}
        <div className="space-y-4 lg:col-start-3 lg:row-start-1">
          {r.targetRoleSignal && (
            <Card hoverable={false} className="border-accent/20 bg-accent/5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-accent mb-1.5">Posicionamento detectado</p>
              <p className="text-xs text-dark/80 leading-relaxed">{r.targetRoleSignal}</p>
            </Card>
          )}

          {priorityActions.length > 0 && (
            <Card hoverable={false}>
              <p className="text-[10px] font-bold uppercase tracking-widest text-accent mb-3">Ações prioritárias</p>
              <ul className="space-y-2.5">
                {priorityActions.map((action, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-4 h-4 rounded-full bg-accent/10 text-accent text-[10px] font-bold flex items-center justify-center mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-xs text-dark/80 leading-relaxed">{action}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {keywordGaps.length > 0 && (
            <Card hoverable={false}>
              <p className="text-[10px] font-bold uppercase tracking-widest text-warning mb-1.5">Keywords ausentes</p>
              <p className="text-[11px] text-muted mb-2">Clique para inserir no Sobre</p>
              <div className="flex flex-wrap gap-1.5">
                {keywordGaps.map(kw => (
                  <KeywordPill key={kw} label={kw} onClick={() => setSobre(v => v ? `${v} ${kw}` : kw)} />
                ))}
              </div>
            </Card>
          )}

          {(r.senioritySignals?.length ?? 0) > 0 && (
            <Card hoverable={false}>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Sinais de senioridade</p>
              <ul className="space-y-1.5">
                {r.senioritySignals!.map((s, i) => (
                  <li key={i} className="text-xs text-dark/70 leading-relaxed flex items-start gap-1.5">
                    <Icon name="Minus" size={10} strokeWidth={2.5} className="text-muted mt-1 shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        {/* ── Editor ──────────────────────────────────────────── */}
        <div className="lg:col-span-2 lg:col-start-1 lg:row-start-1 space-y-4">

          {/* 1. Headline */}
          <Card hoverable={false}>
            <div className="flex items-start justify-between gap-2">
              <SectionStep step={1} title="Headline" hint="Cargo + senioridade + 2-3 tecnologias · Máx. 220 caracteres" badge={<StatusBadge status={headlineStatus()} />} />
              <AIButton
                onClick={handleImproveHeadline}
                loading={improvingHeadline}
                disabled={anyDisabled || !headline.trim()}
              />
            </div>
            <input
              type="text"
              value={headline}
              onChange={e => setHeadline(e.target.value)}
              maxLength={240}
              className="w-full px-4 py-3 rounded-xl border border-border bg-surface text-dark text-sm placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/40 transition-all hover:border-border-hover disabled:opacity-60"
              placeholder="Senior Backend Engineer | Java · Spring Boot · AWS | APIs de alta escala"
              disabled={anyDisabled}
            />
            <CharCount value={headline} max={220} />
          </Card>

          {/* 2. Sobre */}
          <Card hoverable={false}>
            <div className="flex items-start justify-between gap-2">
              <SectionStep step={2} title="Sobre (About)" hint="3-5 parágrafos — abertura específica, tecnologias, impacto, chamada para ação" badge={<StatusBadge status={sobreStatus()} />} />
              <AIButton
                onClick={handleImproveAbout}
                loading={improvingAbout}
                disabled={anyDisabled || !sobre.trim()}
              />
            </div>
            {keywordGaps.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3 items-center">
                <span className="text-xs text-muted">Inserir keyword:</span>
                {keywordGaps.slice(0, 7).map(kw => (
                  <KeywordPill key={kw} label={kw} onClick={() => setSobre(v => v ? `${v} ${kw}` : kw)} />
                ))}
              </div>
            )}
            <textarea
              value={sobre}
              onChange={e => setSobre(e.target.value)}
              rows={9}
              className="w-full px-4 py-3 rounded-xl border border-border bg-surface text-dark text-sm placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/40 transition-all hover:border-border-hover resize-y disabled:opacity-60"
              placeholder="Descreva sua trajetória com especificidade — tecnologias, escala de sistemas, impacto quantificado..."
              disabled={anyDisabled}
            />
          </Card>

          {/* 3. Experiências */}
          <Card hoverable={false}>
            <SectionStep step={3} title="Experiências" hint="Todas as suas vagas — um bullet por linha com verbo de ação + escopo + resultado" badge={<StatusBadge status={expStatus()} />} />

            {experiencias.length === 0 && (
              <div className="mb-3 px-3 py-2.5 rounded-xl bg-warning/8 border border-warning/20 text-xs text-warning/80">
                Nenhuma experiência detectada automaticamente. Adicione manualmente abaixo ou consulte o perfil bruto importado acima.
              </div>
            )}

            {experiencias.length > 0 && snapshot?.rawText && (
              <p className="text-xs text-muted mb-3">
                {experiencias.length} experiência{experiencias.length !== 1 ? 's' : ''} carregada{experiencias.length !== 1 ? 's' : ''} · Se faltar alguma, use o &quot;Perfil bruto&quot; acima como referência.
              </p>
            )}

            <div className="space-y-3">
              {experiencias.map((exp, i) => (
                <ExperienceBlock
                  key={i}
                  exp={exp}
                  index={i}
                  onChangeText={text => setExperiencias(prev => prev.map((e, idx) => idx === i ? { ...e, text } : e))}
                  onChangeHeader={(field, v) => setExperiencias(prev => prev.map((e, idx) => idx === i ? { ...e, [field]: v } : e))}
                  onRemove={() => setExperiencias(prev => prev.filter((_, idx) => idx !== i))}
                  onImprove={() => handleImproveExp(i)}
                  disabled={anyDisabled}
                  improving={improvingExpIdx === i}
                />
              ))}
              {!anyDisabled && (
                <button
                  type="button"
                  onClick={() => setExperiencias(prev => [...prev, { company: '', role: '', text: '' }])}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-accent/30 text-sm font-semibold text-accent hover:border-accent hover:bg-accent/5 transition-colors"
                >
                  <Icon name="Plus" size={14} strokeWidth={2.5} />
                  Adicionar experiência
                </button>
              )}
            </div>
          </Card>

          {/* 4. Competências */}
          <Card hoverable={false}>
            <SectionStep step={4} title="Competências" hint="Digite e pressione Enter para adicionar · Backspace remove a última" badge={<StatusBadge status={skillsStatus()} />} />
            <SkillTagInput skills={competencias} onChange={setCompetencias} disabled={anyDisabled} />
          </Card>

          {/* Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-accent/5 border border-accent/20">
            <div>
              <p className="font-bold text-dark text-sm">Salvar e reavaliar</p>
              <p className="text-xs text-muted mt-0.5">Este texto vira o novo snapshot. A IA recalcula o score.</p>
            </div>
            <Button variant="primary" size="md" onClick={handleSubmit} isLoading={submitting} disabled={anyDisabled}>
              <Icon name="RefreshCw" size={14} strokeWidth={2.5} />
              Reavaliar
            </Button>
          </div>
        </div>

      </div>

      <UpgradeModal isOpen={showUpgrade} onClose={() => setShowUpgrade(false)} variant="analysis" />
    </div>
  );
}
