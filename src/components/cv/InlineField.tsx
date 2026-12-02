'use client';
import { useState, useRef, useEffect, KeyboardEvent, CSSProperties } from 'react';

interface InlineFieldProps {
  value: string;
  onSave: (v: string) => void;
  multiline?: boolean;
  className?: string;
  placeholder?: string;
  ariaLabel: string;
  editMode?: boolean;
}

export function InlineField({
  value,
  onSave,
  multiline = false,
  className = '',
  placeholder = '—',
  ariaLabel,
  editMode = false,
}: InlineFieldProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [hovered, setHovered] = useState(false);
  const [containerHeight, setContainerHeight] = useState(20);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editing && containerRef.current) {
      setContainerHeight(containerRef.current.offsetHeight);
    }
  }, [editing]);

  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [editing]);

  const commit = () => {
    setEditing(false);
    if (draft.trim() !== value.trim()) onSave(draft);
  };

  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') { e.preventDefault(); cancel(); }
    if (!multiline && e.key === 'Enter') { e.preventDefault(); commit(); }
    if (multiline && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); commit(); }
  };

  const handleClick = () => {
    if (editMode && !editing) {
      setDraft(value);
      setEditing(true);
    }
  };

  // Estilo da caixa indicando que o campo é editável
  const editableOutlineStyle: CSSProperties = editMode && !editing ? {
    outline: hovered
      ? '2px solid rgba(139, 92, 246, 0.65)'
      : '2px dashed rgba(139, 92, 246, 0.32)',
    outlineOffset: 2,
    borderRadius: 3,
    cursor: 'text',
    transition: 'outline-color 0.12s ease, outline-style 0.12s ease',
  } : {};

  const editingOutlineStyle: CSSProperties = editing ? {
    outline: '2px solid rgba(139, 92, 246, 0.65)',
    outlineOffset: 2,
    borderRadius: 3,
  } : {};

  return (
    <div
      ref={containerRef}
      className={`relative ${className}`}
      style={{ position: 'relative', display: multiline ? 'block' : 'inline-block' }}
    >
      {/* Texto original — sempre visível, define o tamanho do container */}
      <span
        role={editMode ? 'button' : undefined}
        tabIndex={editMode ? 0 : undefined}
        onClick={handleClick}
        onMouseEnter={() => { if (editMode && !editing) setHovered(true); }}
        onMouseLeave={() => setHovered(false)}
        onKeyDown={(e) => e.key === 'Enter' && handleClick()}
        aria-label={editMode ? ariaLabel : undefined}
        style={{
          display: multiline ? 'block' : 'inline',
          whiteSpace: multiline ? 'pre-wrap' : 'normal',
          wordBreak: 'break-word',
          minHeight: multiline ? '1em' : undefined,
          visibility: editing ? 'hidden' : 'visible',
          ...editableOutlineStyle,
          ...editingOutlineStyle,
        }}
      >
        {value || <span style={{ color: '#bbb', fontStyle: 'italic' }}>{placeholder}</span>}
      </span>

      {/* Textarea overlay — posicionado absolutamente sobre o texto */}
      {editing && (
        <>
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={multiline ? undefined : commit}
            onKeyDown={handleKeyDown}
            aria-label={ariaLabel}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              minHeight: containerHeight,
              resize: 'none',
              overflow: 'hidden',
              border: '2px solid rgba(139, 92, 246, 0.8)',
              borderRadius: multiline ? '3px 3px 0 0' : 3,
              outline: 'none',
              padding: 0,
              margin: 0,
              background: 'rgba(255,255,255,0.97)',
              boxShadow: '0 2px 14px rgba(139,92,246,0.2)',
              fontSize: 'inherit',
              fontFamily: 'inherit',
              lineHeight: 'inherit',
              color: 'inherit',
              fontWeight: 'inherit',
              letterSpacing: 'inherit',
              zIndex: 10,
            }}
          />
          {multiline && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 4,
                padding: '3px 5px',
                zIndex: 11,
                background: 'rgba(255,255,255,0.97)',
                border: '1px solid rgba(139,92,246,0.3)',
                borderTop: 'none',
                borderRadius: '0 0 3px 3px',
                boxShadow: '0 4px 10px rgba(139,92,246,0.12)',
              }}
            >
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); commit(); }}
                aria-label="Confirmar edição"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 3,
                  border: 'none',
                  background: 'rgba(139,92,246,0.85)',
                  color: '#fff',
                  cursor: 'pointer',
                  lineHeight: 1.4,
                }}
              >
                ✓ Salvar
              </button>
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); cancel(); }}
                aria-label="Cancelar edição"
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '2px 6px',
                  borderRadius: 3,
                  border: '1px solid rgba(0,0,0,0.12)',
                  background: 'rgba(255,255,255,0.9)',
                  color: '#666',
                  cursor: 'pointer',
                  lineHeight: 1.4,
                }}
              >
                Esc
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
