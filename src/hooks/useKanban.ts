'use client';

import { useCallback } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { clampKanbanNote } from '@/lib/kanban-notes';
import { MatchRecord } from '@/lib/types';

export type KanbanColumn =
  | 'em-andamento'
  | 'aplicadas'
  | 'entrevista';

export interface KanbanCardState {
  matchId: string;
  column: KanbanColumn;
  notes: string[];
  favorited: boolean;
  archived: boolean;
}

export type KanbanState = Record<string, KanbanCardState>;
export type ColumnOrder = Record<KanbanColumn, string[]>;

export const KANBAN_COLUMNS: { id: KanbanColumn; label: string; color: string; dot: string }[] = [
  { id: 'em-andamento', label: 'Analisadas',    color: 'border-info/50 bg-info/[0.07]',        dot: 'bg-info' },
  { id: 'aplicadas',    label: 'Aplicadas',     color: 'border-warning/50 bg-warning/[0.07]',  dot: 'bg-warning' },
  { id: 'entrevista',   label: 'Entrevistas',   color: 'border-success/50 bg-success/[0.07]',  dot: 'bg-success' },
];

const STORAGE_KEY  = 'cvstriker_kanban_v1';
const ORDER_KEY    = 'cvstriker_kanban_order_v1';

const DEFAULT_ORDER: ColumnOrder = { 'em-andamento': [], 'aplicadas': [], 'entrevista': [] };

function defaultCard(matchId: string): KanbanCardState {
  return { matchId, column: 'em-andamento', notes: [], favorited: false, archived: false };
}

function removeFromAllCols(order: ColumnOrder, matchId: string): ColumnOrder {
  const next = { ...order };
  (Object.keys(next) as KanbanColumn[]).forEach((col) => {
    next[col] = next[col].filter((id) => id !== matchId);
  });
  return next;
}

export function useKanban(matches: MatchRecord[]) {
  const [state, setState]           = useLocalStorage<KanbanState>(STORAGE_KEY, {});
  const [columnOrder, setColOrder]  = useLocalStorage<ColumnOrder>(ORDER_KEY, DEFAULT_ORDER);

  const getCard = useCallback(
    (matchId: string): KanbanCardState => {
      const stored = state[matchId] as (KanbanCardState & { note?: string; badges?: unknown[] }) | undefined;
      if (!stored) return defaultCard(matchId);
      const raw =
        stored.notes ?? (stored.note ? [stored.note as string] : []);
      const notes = raw.map((n) => clampKanbanNote(n));
      return { ...stored, notes };
    },
    [state]
  );

  const getColumnCards = useCallback(
    (column: KanbanColumn): MatchRecord[] => {
      const active = matches.filter((m) => {
        const c = getCard(m.matchId);
        return !c.archived && c.column === column;
      });
      const order = columnOrder[column] ?? [];
      return [...active].sort((a, b) => {
        const ai = order.indexOf(a.matchId);
        const bi = order.indexOf(b.matchId);
        if (ai === -1 && bi === -1) return new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime();
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      });
    },
    [matches, getCard, columnOrder]
  );

  const moveCard = useCallback(
    (matchId: string, column: KanbanColumn) => {
      const newOrder = removeFromAllCols({ ...columnOrder }, matchId);
      newOrder[column] = [...(newOrder[column] ?? []), matchId];
      setColOrder(newOrder);
      setState({ ...state, [matchId]: { ...getCard(matchId), column } });
    },
    [state, setState, getCard, columnOrder, setColOrder]
  );

  // Reorder within or across columns — inserts dragged card before/after target
  const reorderCard = useCallback(
    (draggedId: string, targetId: string, position: 'before' | 'after') => {
      const targetColumn = getCard(targetId).column;

      const newOrder = removeFromAllCols({ ...columnOrder }, draggedId);
      const colArr = [...(newOrder[targetColumn] ?? [])];
      if (!colArr.includes(targetId)) colArr.push(targetId);
      const idx = colArr.indexOf(targetId);
      colArr.splice(position === 'before' ? idx : idx + 1, 0, draggedId);
      newOrder[targetColumn] = colArr;
      setColOrder(newOrder);

      // update column if different
      const draggedCard = getCard(draggedId);
      if (draggedCard.column !== targetColumn) {
        setState({ ...state, [draggedId]: { ...draggedCard, column: targetColumn } });
      }
    },
    [state, setState, getCard, columnOrder, setColOrder]
  );

  const addNote = useCallback(
    (matchId: string, note: string) => {
      const card = getCard(matchId);
      const next = clampKanbanNote(note);
      if (!next) return;
      setState({ ...state, [matchId]: { ...card, notes: [...card.notes, next] } });
    },
    [state, setState, getCard]
  );

  const deleteNote = useCallback(
    (matchId: string, index: number) => {
      const card = getCard(matchId);
      setState({ ...state, [matchId]: { ...card, notes: card.notes.filter((_, i) => i !== index) } });
    },
    [state, setState, getCard]
  );

  const archiveCard = useCallback(
    (matchId: string) => {
      const newOrder = removeFromAllCols({ ...columnOrder }, matchId);
      setColOrder(newOrder);
      setState({ ...state, [matchId]: { ...getCard(matchId), archived: true } });
    },
    [state, setState, getCard, columnOrder, setColOrder]
  );

  const unarchiveCard = useCallback(
    (matchId: string) => {
      const newOrder = { ...columnOrder };
      newOrder['em-andamento'] = [...(newOrder['em-andamento'] ?? []), matchId];
      setColOrder(newOrder);
      setState({ ...state, [matchId]: { ...getCard(matchId), archived: false, column: 'em-andamento' } });
    },
    [state, setState, getCard, columnOrder, setColOrder]
  );

  const getArchivedCards = useCallback(
    (): MatchRecord[] => matches.filter((m) => getCard(m.matchId).archived),
    [matches, getCard]
  );

  const deleteCard = useCallback(
    (matchId: string) => {
      const newOrder = removeFromAllCols({ ...columnOrder }, matchId);
      setColOrder(newOrder);
      const { [matchId]: _, ...rest } = state;
      setState(rest);
    },
    [state, setState, columnOrder, setColOrder]
  );

  return { getCard, moveCard, reorderCard, addNote, deleteNote, archiveCard, unarchiveCard, deleteCard, getColumnCards, getArchivedCards };
}
