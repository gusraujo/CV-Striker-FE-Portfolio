'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/shared/Icon';
import { CvProfile } from '@/lib/types';

const AREA_COLORS: Record<string, string> = {
  Tecnologia: 'bg-accent/10 text-accent',
  Produto:    'bg-sky/10 text-sky-600',
  Dados:      'bg-purple-100 text-purple-600',
  Comercial:  'bg-orange-100 text-orange-600',
  Design:     'bg-pink-100 text-pink-600',
  Liderança:  'bg-success/10 text-success',
  Outro:      'bg-surface-muted text-muted',
};

const LANG_LABELS: Record<string, string> = { PT_BR: 'PT', EN: 'EN', ES: 'ES' };

function parseDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime()) || d.getFullYear() < 2000) return null;
  return d;
}

function formatDate(iso: string | null | undefined): string {
  const d = parseDate(iso);
  if (!d) return '—';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getStatus(profile: CvProfile): 'base' | 'rascunho' | 'desatualizado' | 'ativo' {
  if (profile.isPrimary) return 'base';
  if (!profile.resumeData) return 'rascunho';
  const d = parseDate(profile.updatedAt);
  if (!d) return 'ativo';
  const diffDays = (Date.now() - d.getTime()) / 86_400_000;
  if (diffDays > 45) return 'desatualizado';
  return 'ativo';
}

const STATUS_CONFIG = {
  base:          { label: 'Base',          className: 'bg-accent text-white' },
  ativo:         { label: 'Ativo',         className: 'bg-success/15 text-success' },
  desatualizado: { label: 'Desatualizado', className: 'bg-warning/15 text-warning' },
  rascunho:      { label: 'Rascunho',      className: 'bg-surface-muted text-muted border border-border' },
};

interface CvProfileCardProps {
  profile: CvProfile;
  onEdit: (profile: CvProfile) => void;
  onDuplicate: (profile: CvProfile) => void;
  onArchive: (profile: CvProfile) => void;
  onSetPrimary: (profile: CvProfile) => void;
  onRetranslate?: (profile: CvProfile) => void;
  onLinkAndEdit?: (profile: CvProfile) => Promise<void>;
}

export function CvProfileCard({ profile, onEdit, onDuplicate, onArchive, onSetPrimary, onRetranslate, onLinkAndEdit }: CvProfileCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [linking, setLinking] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const status = getStatus(profile);
  const statusCfg = STATUS_CONFIG[status];
  const areaColor = AREA_COLORS[profile.area ?? 'Outro'] ?? AREA_COLORS.Outro;

  const initials = profile.name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const lastEdited = formatDate(profile.updatedAt);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  return (
    <div className="bg-surface border border-border rounded-2xl flex flex-col shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition-all duration-200 hover:border-border-hover hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(107,79,255,0.10)]">
      <div className="p-5 flex flex-col gap-4 flex-1">

        {/* Header */}
        <div className="flex items-start gap-3">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm text-white shrink-0"
            style={{ background: 'var(--gradient-cta)' }}
          >
            {initials}
          </div>

          <div className="flex-1 min-w-0">
            <p className="font-bold text-dark truncate leading-snug">{profile.name}</p>
            <p className="text-xs text-muted truncate mt-0.5">{profile.targetRole}</p>
          </div>

          {/* Kebab menu */}
          <div className="relative shrink-0" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-dark hover:bg-surface-muted transition-colors"
              aria-label="Mais ações"
            >
              <Icon name="MoreVertical" size={16} strokeWidth={2} />
            </button>

            <div
              className="absolute right-0 top-[calc(100%+4px)] rounded-xl border border-border bg-surface py-1.5 z-50 min-w-[172px]"
              style={{
                boxShadow: '0 8px 32px rgba(107,79,255,0.12), 0 2px 8px rgba(0,0,0,0.07)',
                opacity: menuOpen ? 1 : 0,
                transform: menuOpen ? 'translateY(0) scale(1)' : 'translateY(-6px) scale(0.97)',
                transition: 'opacity 0.16s ease, transform 0.16s ease',
                pointerEvents: menuOpen ? 'auto' : 'none',
              }}
            >
              <button
                onClick={() => { setMenuOpen(false); onEdit(profile); }}
                className="flex items-center gap-2.5 w-[calc(100%-8px)] mx-1 px-3 py-2 rounded-lg text-sm text-dark hover:bg-surface-muted transition-colors"
              >
                <Icon name="Pencil" size={14} strokeWidth={2} />
                Editar foco
              </button>

              <button
                onClick={() => { setMenuOpen(false); onDuplicate(profile); }}
                className="flex items-center gap-2.5 w-[calc(100%-8px)] mx-1 px-3 py-2 rounded-lg text-sm text-dark hover:bg-surface-muted transition-colors"
              >
                <Icon name="Copy" size={14} strokeWidth={2} />
                Duplicar
              </button>

              {!profile.isPrimary && (
                <button
                  onClick={() => { setMenuOpen(false); onSetPrimary(profile); }}
                  className="flex items-center gap-2.5 w-[calc(100%-8px)] mx-1 px-3 py-2 rounded-lg text-sm text-dark hover:bg-surface-muted transition-colors"
                >
                  <Icon name="Star" size={14} strokeWidth={2} />
                  Definir como base
                </button>
              )}

              {profile.derivationType === 'TRANSLATED' && onRetranslate && (
                <button
                  onClick={() => { setMenuOpen(false); onRetranslate(profile); }}
                  className="flex items-center gap-2.5 w-[calc(100%-8px)] mx-1 px-3 py-2 rounded-lg text-sm text-dark hover:bg-surface-muted transition-colors"
                >
                  <Icon name="RefreshCw" size={14} strokeWidth={2} />
                  Retraduzir do Base
                </button>
              )}

              {!profile.isPrimary && (
                <>
                  <div className="my-1 h-px bg-border mx-2" />
                  <button
                    onClick={() => { setMenuOpen(false); onArchive(profile); }}
                    className="flex items-center gap-2.5 w-[calc(100%-8px)] mx-1 px-3 py-2 rounded-lg text-sm text-danger hover:bg-danger/5 transition-colors"
                  >
                    <Icon name="Archive" size={14} strokeWidth={2} />
                    Arquivar
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap gap-1.5">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusCfg.className}`}>
            {statusCfg.label}
          </span>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${areaColor}`}>
            {profile.area}
          </span>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface-muted text-muted border border-border">
            {profile.seniority}
          </span>
          {profile.derivationType === 'TRANSLATED' ? (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-sky-100 text-sky-600 border border-sky-200 flex items-center gap-1">
              <Icon name="Globe" size={10} strokeWidth={2.5} />
              {LANG_LABELS[profile.lang] ?? profile.lang}
            </span>
          ) : (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface-muted text-muted border border-border">
              {LANG_LABELS[profile.lang] ?? profile.lang}
            </span>
          )}
        </div>

        {/* Keywords */}
        {profile.priorityKeywords.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {profile.priorityKeywords.slice(0, 4).map((kw) => (
              <span key={kw} className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-accent/8 text-accent/80">
                {kw}
              </span>
            ))}
            {profile.priorityKeywords.length > 4 && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-surface-muted text-muted">
                +{profile.priorityKeywords.length - 4}
              </span>
            )}
          </div>
        )}

        {/* Last edited */}
        <p className="text-xs text-muted" suppressHydrationWarning>
          Atualizado em {lastEdited}
          {parseDate(profile.lastUsedAt) && (
            <span className="ml-2 text-muted/60">
              · Usado em {parseDate(profile.lastUsedAt)!.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
            </span>
          )}
        </p>
      </div>

      {/* Actions footer */}
      <div className="px-5 pb-5">
        {profile.sourceResumeId ? (
          <div className="flex gap-2">
            <Link
              href={`/dashboard/curriculos/${profile.sourceResumeId}/preview?lang=${profile.lang}`}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold border border-accent text-accent hover:bg-accent/5 transition-all hover:-translate-y-px active:scale-[0.98]"
            >
              <Icon name="Eye" size={14} strokeWidth={2.5} />
              Visualizar
            </Link>
            <Link
              href={`/dashboard/curriculos/${profile.sourceResumeId}`}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all hover:opacity-90 hover:-translate-y-px active:scale-[0.98]"
              style={{ background: 'var(--gradient-cta)', color: 'white' }}
            >
              <Icon name="PenLine" size={14} strokeWidth={2.5} />
              Editar
            </Link>
          </div>
        ) : onLinkAndEdit ? (
          <button
            onClick={async () => {
              if (linking) return;
              setLinking(true);
              try { await onLinkAndEdit(profile); } finally { setLinking(false); }
            }}
            disabled={linking}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 hover:-translate-y-px active:scale-[0.98] disabled:opacity-60"
            style={{ background: 'var(--gradient-cta)' }}
          >
            {linking ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Icon name="PenLine" size={14} strokeWidth={2.5} />
            )}
            {linking ? 'Preparando editor…' : 'Editar currículo'}
          </button>
        ) : (
          <div
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-muted border border-border cursor-not-allowed"
            title="Editor indisponível para este perfil."
          >
            <Icon name="PenLine" size={14} strokeWidth={2.5} />
            Editor indisponível
          </div>
        )}
      </div>
    </div>
  );
}
