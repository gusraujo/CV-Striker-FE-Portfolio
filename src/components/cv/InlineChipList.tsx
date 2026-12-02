'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';

interface InlineChipListProps {
  items: string[];
  onSave: (items: string[]) => void;
  chipClassName?: string;
  addButtonLabel?: string;
  ariaLabel: string;
  editMode?: boolean;
}

export function InlineChipList({
  items,
  onSave,
  chipClassName = '',
  addButtonLabel = 'Adicionar',
  ariaLabel,
  editMode = false,
}: InlineChipListProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [hoveredRemove, setHoveredRemove] = useState<number | null>(null);
  const [addHovered, setAddHovered] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (adding && inputRef.current) {
      inputRef.current.focus();
    }
  }, [adding]);

  const removeItem = (index: number) => {
    onSave(items.filter((_, i) => i !== index));
  };

  const confirmAdd = () => {
    const trimmed = draft.trim();
    if (trimmed) {
      onSave([...items, trimmed]);
    }
    setDraft('');
    setAdding(false);
  };

  const cancelAdd = () => {
    setDraft('');
    setAdding(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); confirmAdd(); }
    if (e.key === 'Escape') { e.preventDefault(); cancelAdd(); }
  };

  const baseChipClass =
    'inline-flex items-center gap-1 px-2 py-0.5 rounded text-inherit font-inherit leading-none border border-current/20 bg-current/5';

  return (
    <span
      role="list"
      aria-label={ariaLabel}
      style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}
    >
      {items.filter(Boolean).map((item, i) => (
        <span
          key={`${i}-${item}`}
          role="listitem"
          className={`${baseChipClass} ${chipClassName}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
        >
          {item}
          {editMode && (
            <button
              type="button"
              onClick={() => removeItem(i)}
              onMouseEnter={() => setHoveredRemove(i)}
              onMouseLeave={() => setHoveredRemove(null)}
              aria-label={`Remover ${item}`}
              style={{
                background: hoveredRemove === i ? 'rgba(239, 68, 68, 0.15)' : 'none',
                border: 'none',
                cursor: 'pointer',
                marginLeft: 2,
                padding: '2px 5px',
                borderRadius: 3,
                lineHeight: 1,
                fontSize: '1em',
                fontWeight: 'bold',
                opacity: hoveredRemove === i ? 1 : 0.55,
                verticalAlign: 'middle',
                color: hoveredRemove === i ? 'rgb(239, 68, 68)' : 'inherit',
                transition: 'all 0.12s ease',
              }}
            >
              ×
            </button>
          )}
        </span>
      ))}

      {editMode && (
        adding ? (
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={confirmAdd}
            onKeyDown={handleKeyDown}
            aria-label="Novo item"
            style={{
              fontSize: 'inherit',
              lineHeight: 'inherit',
              border: '1px solid rgba(139, 92, 246, 0.6)',
              borderRadius: 4,
              padding: '2px 8px',
              outline: 'none',
              minWidth: 80,
              maxWidth: 160,
              background: 'rgba(139, 92, 246, 0.05)',
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            onMouseEnter={() => setAddHovered(true)}
            onMouseLeave={() => setAddHovered(false)}
            aria-label={`${addButtonLabel} para ${ariaLabel}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 'inherit',
              fontFamily: 'inherit',
              cursor: 'pointer',
              background: addHovered ? 'rgba(139, 92, 246, 0.1)' : 'none',
              border: addHovered
                ? '1px solid rgba(139, 92, 246, 0.6)'
                : '1px dashed currentColor',
              borderRadius: 4,
              padding: '2px 8px',
              opacity: addHovered ? 1 : 0.55,
              lineHeight: 'inherit',
              color: addHovered ? 'rgb(139, 92, 246)' : 'inherit',
              transition: 'all 0.12s ease',
            }}
          >
            + {addButtonLabel}
          </button>
        )
      )}
    </span>
  );
}
