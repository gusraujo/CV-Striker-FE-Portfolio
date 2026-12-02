/** Limite de caracteres por nota no Kanban (localStorage). */
export const KANBAN_NOTE_MAX_LENGTH = 500;

export function clampKanbanNote(text: string): string {
  const t = text.trim();
  if (t.length <= KANBAN_NOTE_MAX_LENGTH) return t;
  return t.slice(0, KANBAN_NOTE_MAX_LENGTH);
}
