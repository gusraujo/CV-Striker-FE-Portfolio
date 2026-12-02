'use client';

import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/shared/Icon';
import { Button } from '@/components/shared/Button';
import { KANBAN_NOTE_MAX_LENGTH, clampKanbanNote } from '@/lib/kanban-notes';
import { MatchRecord } from '@/lib/types';
import { KanbanCardState, KanbanColumn } from '@/hooks/useKanban';

/** `true` para mostrar o botão ⋯ e o painel de notas no card. */
const SHOW_KANBAN_NOTES_UI = false;

function KanbanNoteItem({ note, onDelete }: { note: string; onDelete: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);
  const [overflowsCollapsed, setOverflowsCollapsed] = useState(false);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el || expanded) return;
    const measure = () => {
      const p = textRef.current;
      if (!p) return;
      setOverflowsCollapsed(p.scrollHeight > p.clientHeight + 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [note, expanded]);

  const showToggle = expanded || overflowsCollapsed;
  const textClass =
    'min-w-0 flex-1 text-xs text-dark leading-snug break-words [overflow-wrap:anywhere]' +
    (expanded ? '' : ' line-clamp-3');

  return (
    <div className="flex w-full min-w-0 flex-col gap-0.5 bg-surface-muted rounded-lg px-2 py-1.5 group">
      <div className="flex items-start gap-1.5">
        <p ref={textRef} className={textClass}>
          {note}
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="shrink-0 w-5 h-5 flex items-center justify-center rounded-md text-muted opacity-0 group-hover:opacity-100 hover:text-dark hover:bg-surface/60 active:scale-95 transition-all duration-200"
          aria-label="Apagar nota"
        >
          <Icon name="X" size={13} strokeWidth={2.5} />
        </button>
      </div>
      {showToggle && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
          className="text-[10px] font-semibold text-accent hover:underline self-start"
        >
          {expanded ? 'Ver menos' : 'Ver mais'}
        </button>
      )}
    </div>
  );
}

interface KanbanCardProps {
  match: MatchRecord;
  cardState: KanbanCardState;
  isDragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onMove: (column: KanbanColumn) => void;
  onAddNote: (note: string) => void;
  onDeleteNote: (index: number) => void;
  onArchive: () => void;
}

function scoreClass(s: number) {
  return s >= 80
    ? 'bg-success/12 text-success border-success/25'
    : s >= 60
    ? 'bg-warning/12 text-warning border-warning/25'
    : 'bg-danger/12 text-danger border-danger/25';
}

export function KanbanCard({
  match,
  cardState,
  isDragging,
  onDragStart,
  onDragEnd,
  onAddNote,
  onDeleteNote,
  onArchive,
}: KanbanCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [dragHeight, setDragHeight] = useState(120);
  const menuRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  /** Uma linha de texto no textarea (text-xs + leading-snug); máx. ~6 linhas visíveis */
  const NOTE_LINE_PX = 18;
  const TEXTAREA_MAX_LINES = 6;

  function adjustNoteTextareaHeight() {
    const el = textareaRef.current;
    if (!el) return;
    const maxH = NOTE_LINE_PX * TEXTAREA_MAX_LINES;
    el.style.height = 'auto';
    el.style.height = `${Math.min(maxH, Math.max(NOTE_LINE_PX, el.scrollHeight))}px`;
  }

  useEffect(() => {
    if (!menuOpen) return;
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  // Focus textarea when menu opens; sync height after open / content
  useEffect(() => {
    if (!menuOpen) return;
    const t = setTimeout(() => {
      textareaRef.current?.focus();
      adjustNoteTextareaHeight();
    }, 50);
    return () => clearTimeout(t);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    adjustNoteTextareaHeight();
  }, [noteInput, menuOpen]);

  const notes = cardState.notes ?? [];

  function commitNote() {
    const next = clampKanbanNote(noteInput);
    if (next) {
      onAddNote(next);
      setNoteInput('');
    }
  }

  function handleNoteKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      commitNote();
    }
    if (e.key === 'Escape') setMenuOpen(false);
  }

  function handleDragStart(e: React.DragEvent<HTMLDivElement>) {
    e.dataTransfer.effectAllowed = 'move';
    if (cardRef.current) {
      setDragHeight(cardRef.current.offsetHeight);
      const rect = cardRef.current.getBoundingClientRect();
      const clone = cardRef.current.cloneNode(true) as HTMLElement;
      clone.style.cssText = [
        'position:fixed',
        'top:-9999px',
        'left:-9999px',
        `width:${rect.width}px`,
        'opacity:1',
        'transform:rotate(1.5deg) scale(1.02)',
        'box-shadow:0 24px 60px rgba(107,79,255,0.22),0 8px 20px rgba(0,0,0,0.10)',
        'border-radius:16px',
        'pointer-events:none',
      ].join(';');
      document.body.appendChild(clone);
      e.dataTransfer.setDragImage(clone, e.clientX - rect.left, e.clientY - rect.top);
      setTimeout(() => document.body.removeChild(clone), 0);
    }
    onDragStart();
  }

  return (
    <div
      ref={cardRef}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
      className={isDragging
        ? 'rounded-2xl border-2 border-dashed border-accent/25 bg-accent/3'
        : 'bg-surface border border-border rounded-2xl flex flex-col gap-0 transition-all duration-150 cursor-grab active:cursor-grabbing select-none shadow-[0_2px_12px_rgba(0,0,0,0.07)] hover:border-accent/30 hover:shadow-[0_6px_28px_rgba(107,79,255,0.18)]'
      }
      style={isDragging ? { height: dragHeight } : undefined}
    >
    {!isDragging && (<>
      {/* Card body — relative so dropdown is positioned within card width */}
      <div className="p-4 flex flex-col gap-3 relative" ref={menuRef}>

        {/* Row 1: title + menu */}
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <p
              className="font-bold text-dark leading-snug truncate"
              style={{ fontFamily: 'var(--font-family-display)' }}
            >
              {match.jobTitle || 'Vaga sem título'}
            </p>
            {match.companyName && (
              <p className="text-xs text-muted mt-0.5 truncate">{match.companyName}</p>
            )}
            <p className="text-xs text-muted mt-0.5" suppressHydrationWarning>
              {new Date(match.analyzedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
            </p>
          </div>

          {SHOW_KANBAN_NOTES_UI && (
            <>
              {/* ··· button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((v) => !v);
                }}
                className="relative shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-text-light hover:text-dark hover:bg-surface-muted transition-colors"
                aria-label="Notas"
              >
                <Icon name="MoreHorizontal" size={15} strokeWidth={2} />
                {notes.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-0.5 bg-accent rounded-full flex items-center justify-center text-[9px] font-bold text-white leading-none">
                    {notes.length}
                  </span>
                )}
              </button>
            </>
          )}
        </div>

        {SHOW_KANBAN_NOTES_UI && (
          <>
            {/* Dropdown — spans full card width, always in DOM for animation */}
            <div
              className="absolute left-0 right-0 top-[42px] z-50 mx-3 min-w-0 bg-surface border border-border rounded-2xl shadow-[0_8px_32px_rgba(107,79,255,0.14),0_2px_8px_rgba(0,0,0,0.06)] p-2 flex flex-col gap-1"
              style={{
                opacity: menuOpen ? 1 : 0,
                transform: menuOpen ? 'translateY(0) scale(1)' : 'translateY(-6px) scale(0.97)',
                transition: 'opacity 0.18s ease, transform 0.18s ease',
                pointerEvents: menuOpen ? 'auto' : 'none',
              }}
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted px-1">Notas</p>

              {notes.length > 0 && (
                <div className="flex w-full min-w-0 flex-col gap-1 max-h-48 overflow-y-auto">
                  {notes.map((note, i) => (
                    <KanbanNoteItem key={i} note={note} onDelete={() => onDeleteNote(i)} />
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-0.5 border border-border rounded-lg px-2 py-1.5 bg-surface focus-within:border-accent/50 focus-within:ring-2 focus-within:ring-accent/15 transition-all">
                <div className="flex items-start gap-1.5">
                  <textarea
                    ref={textareaRef}
                    value={noteInput}
                    onChange={(e) => {
                      setNoteInput(e.target.value.slice(0, KANBAN_NOTE_MAX_LENGTH));
                      requestAnimationFrame(adjustNoteTextareaHeight);
                    }}
                    onKeyDown={handleNoteKeyDown}
                    onBlur={commitNote}
                    placeholder="Adicionar nota..."
                    rows={1}
                    maxLength={KANBAN_NOTE_MAX_LENGTH}
                    className="flex-1 text-xs text-dark bg-transparent outline-none placeholder-text-light min-w-0 resize-none overflow-y-auto overflow-x-hidden leading-snug"
                    style={{
                      border: 'none',
                      padding: 0,
                      borderRadius: 0,
                      minHeight: `${NOTE_LINE_PX}px`,
                      maxHeight: `${NOTE_LINE_PX * TEXTAREA_MAX_LINES}px`,
                    }}
                  />
                  {noteInput.trim() && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        commitNote();
                      }}
                      className="shrink-0 text-accent hover:text-accent-hover transition-colors"
                      aria-label="Salvar nota"
                    >
                      <Icon name="Check" size={13} strokeWidth={2.5} />
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-right text-muted tabular-nums">
                  {noteInput.length}/{KANBAN_NOTE_MAX_LENGTH}
                </p>
              </div>

              <p className="text-[11px] text-text-light text-center">
                <kbd className="font-semibold text-muted">Enter</kbd> salva
              </p>
            </div>
          </>
        )}

        {/* Row 2: Scores */}
        {(match.overallScore !== undefined || match.atsScore !== undefined) && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {match.overallScore !== undefined && (
              <span className={`text-xs font-bold px-2.5 py-1 rounded-xl border ${scoreClass(match.overallScore)}`}>
                Match {match.overallScore}
              </span>
            )}
            {match.atsScore !== undefined && match.atsScore > 0 && (
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-xl border ${scoreClass(match.atsScore)}`}>
                ATS {match.atsScore}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Card footer */}
      <div className="px-4 pb-4 pt-3 flex items-center gap-2 border-t border-border/60">
        <Link href={`/dashboard/historico/${match.matchId}`} className="flex-1">
          <Button variant="primary" size="sm" className="w-full">Ver análise</Button>
        </Link>
        <Link href={`/dashboard/historico/${match.matchId}/cv-builder`}>
          <Button variant="secondary" size="sm">PDF</Button>
        </Link>
        <button
          onClick={(e) => { e.stopPropagation(); onArchive(); }}
          className="flex items-center justify-center w-9 h-9 rounded-lg border border-border text-muted hover:text-dark hover:border-border-hover hover:bg-surface-muted transition-colors shrink-0"
          title="Arquivar vaga"
        >
          <Icon name="Archive" size={16} strokeWidth={2.5} />
        </button>
      </div>
    </>)}
    </div>
  );
}
