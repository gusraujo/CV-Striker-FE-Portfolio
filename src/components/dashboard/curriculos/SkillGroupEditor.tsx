'use client';

import { useRef, useState } from 'react';
import { autoGroupSkills, makeGroup, splitTechnicalSoft, SkillGroup } from '@/lib/skill-grouping';
import { Icon } from '@/components/shared/Icon';

interface Props {
  groups: SkillGroup[];
  onChange: (groups: SkillGroup[]) => void;
  error?: string;
  onAiOrganize?: () => Promise<void>;
  aiOrganizing?: boolean;
}

interface MoveMenu {
  groupId: string;
  skill: string;
}

export function SkillGroupEditor({ groups, onChange, error, onAiOrganize, aiOrganizing }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [addInputs, setAddInputs] = useState<Record<string, string>>({});
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});
  const [moveMenu, setMoveMenu] = useState<MoveMenu | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  // ── Group operations ───────────────────────────────────────────────────────

  const addGroup = () => {
    onChange([...groups, makeGroup()]);
  };

  const removeGroup = (id: string) => {
    const removed = groups.find((g) => g.id === id);
    if (!removed) return;

    const remaining = groups.filter((g) => g.id !== id);
    if (removed.skills.length === 0) {
      onChange(remaining);
      return;
    }

    const otherIndex = remaining.findIndex((g) => g.name.trim().toLowerCase() === 'outras');
    if (otherIndex >= 0) {
      const next = [...remaining];
      const other = next[otherIndex];
      const seen = new Set(other.skills.map((s) => s.toLowerCase()));
      const mergedSkills = [...other.skills];
      for (const skill of removed.skills) {
        const key = skill.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          mergedSkills.push(skill);
        }
      }
      next[otherIndex] = { ...other, skills: mergedSkills };
      onChange(next);
    } else {
      onChange([...remaining, { ...makeGroup('Outras'), skills: removed.skills }]);
    }

    if (moveMenu?.groupId === id) setMoveMenu(null);
  };

  const startRename = (g: SkillGroup) => {
    setEditingId(g.id);
    setEditingName(g.name);
    setTimeout(() => editInputRef.current?.focus(), 0);
  };

  const commitRename = (id: string) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      onChange(groups.map((g) => (g.id === id ? { ...g, name: trimmed } : g)));
    }
    setEditingId(null);
  };

  const moveGroupUp = (idx: number) => {
    if (idx === 0) return;
    const next = [...groups];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    onChange(next);
  };

  const moveGroupDown = (idx: number) => {
    if (idx === groups.length - 1) return;
    const next = [...groups];
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
    onChange(next);
  };

  // ── Skill operations ───────────────────────────────────────────────────────

  const addSkill = (groupId: string) => {
    const val = addInputs[groupId]?.trim() ?? '';
    if (!val) return;

    const allSkills = groups.flatMap((g) => g.skills.map((s) => s.toLowerCase()));
    if (allSkills.includes(val.toLowerCase())) {
      setAddErrors((prev) => ({ ...prev, [groupId]: `"${val}" já existe em outro grupo.` }));
      return;
    }

    onChange(groups.map((g) => (g.id === groupId ? { ...g, skills: [...g.skills, val] } : g)));
    setAddInputs((prev) => ({ ...prev, [groupId]: '' }));
    setAddErrors((prev) => ({ ...prev, [groupId]: '' }));
  };

  const removeSkill = (groupId: string, skill: string) => {
    onChange(groups.map((g) => (g.id === groupId ? { ...g, skills: g.skills.filter((s) => s !== skill) } : g)));
    if (moveMenu?.groupId === groupId && moveMenu.skill === skill) setMoveMenu(null);
  };

  const moveSkillTo = (fromGroupId: string, skill: string, toGroupId: string) => {
    onChange(
      groups.map((g) => {
        if (g.id === fromGroupId) return { ...g, skills: g.skills.filter((s) => s !== skill) };
        if (g.id === toGroupId) return { ...g, skills: [...g.skills, skill] };
        return g;
      }),
    );
    setMoveMenu(null);
  };

  const handleAutoOrganize = () => {
    const all = groups.flatMap((g) => g.skills);
    onChange(autoGroupSkills(all));
  };

  const isMoveMenuOpen = (groupId: string, skill: string) =>
    moveMenu?.groupId === groupId && moveMenu.skill === skill;

  const handleSplitTechnicalSoft = () => {
    onChange(splitTechnicalSoft(groups.flatMap((g) => g.skills)));
  };

  return (
    <div className="space-y-1.5">
      {groups.length === 0 && (
        <p className="text-sm text-dark/40 py-2">Nenhuma categoria ainda. Adicione uma abaixo.</p>
      )}

      {groups.map((group, idx) => (
        <div key={group.id} className="border border-border rounded-xl p-2.5 space-y-2 bg-surface">
          {/* Group header */}
          <div className="flex items-center gap-1.5">
            {/* Reorder */}
            <div className="flex flex-col shrink-0">
              <button
                type="button"
                onClick={() => moveGroupUp(idx)}
                disabled={idx === 0}
                aria-label="Mover grupo para cima"
                className="text-dark/25 hover:text-dark disabled:opacity-20 transition-colors leading-none"
              >
                <Icon name="ChevronUp" size={12} />
              </button>
              <button
                type="button"
                onClick={() => moveGroupDown(idx)}
                disabled={idx === groups.length - 1}
                aria-label="Mover grupo para baixo"
                className="text-dark/25 hover:text-dark disabled:opacity-20 transition-colors leading-none"
              >
                <Icon name="ChevronDown" size={12} />
              </button>
            </div>

            {/* Name / rename — click name to edit */}
            {editingId === group.id ? (
              <input
                ref={editInputRef}
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename(group.id);
                  if (e.key === 'Escape') setEditingId(null);
                }}
                onBlur={() => commitRename(group.id)}
                className="flex-1 min-w-0 border border-accent rounded-lg px-2 py-0.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            ) : (
              <button
                type="button"
                onClick={() => startRename(group)}
                title="Clique para renomear"
                className="flex-1 min-w-0 text-left text-xs font-semibold text-dark truncate hover:text-accent transition-colors"
              >
                {group.name}
                <span className="ml-1 text-dark/25 text-[10px]">✎</span>
              </button>
            )}

            {/* Delete */}
            <button
              type="button"
              onClick={() => removeGroup(group.id)}
              aria-label={`Remover grupo ${group.name} e mover skills para Outras`}
              title="Remove a categoria e move as skills para Outras"
              className="shrink-0 text-dark/25 hover:text-danger transition-colors"
            >
              <Icon name="Trash2" size={12} />
            </button>
          </div>

          {/* Skill chips */}
          {group.skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {group.skills.map((skill) => (
                <div key={skill} className="relative">
                  <div className="flex items-center gap-1 bg-accent/10 border border-accent/20 rounded-full pl-2.5 pr-1.5 py-0.5">
                    <span className="text-xs font-semibold text-accent leading-none">{skill}</span>

                    {groups.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setMoveMenu(isMoveMenuOpen(group.id, skill) ? null : { groupId: group.id, skill })
                        }
                        aria-label={`Mover ${skill} para outro grupo`}
                        className="text-accent/50 hover:text-accent transition-colors"
                      >
                        <Icon name="ArrowRight" size={10} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => removeSkill(group.id, skill)}
                      aria-label={`Remover ${skill}`}
                      className="text-accent/50 hover:text-danger transition-colors"
                    >
                      <Icon name="X" size={10} strokeWidth={2.5} />
                    </button>
                  </div>

                  {/* Move dropdown */}
                  {isMoveMenuOpen(group.id, skill) && (
                    <div className="absolute z-20 top-full mt-1 left-0 bg-surface rounded-xl shadow-lg border border-border overflow-hidden min-w-[150px]">
                      <p className="px-3 py-1.5 text-[10px] font-semibold text-dark/40 uppercase tracking-wider">
                        Mover para
                      </p>
                      {groups
                        .filter((g) => g.id !== group.id)
                        .map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => moveSkillTo(group.id, skill, g.id)}
                            className="w-full text-left px-3 py-2 text-xs text-dark hover:bg-surface-muted transition-colors"
                          >
                            {g.name}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {group.skills.length === 0 && (
            <p className="text-[11px] text-dark/30 italic">Nenhuma skill.</p>
          )}

          {/* Add skill */}
          <div className="flex gap-1.5">
            <input
              value={addInputs[group.id] ?? ''}
              onChange={(e) => {
                setAddInputs((prev) => ({ ...prev, [group.id]: e.target.value }));
                if (addErrors[group.id]) setAddErrors((prev) => ({ ...prev, [group.id]: '' }));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill(group.id);
                }
              }}
              placeholder="Adicionar skill..."
              className="flex-1 border border-border rounded-lg px-2.5 py-1 text-xs text-dark focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/20 transition-colors"
            />
            <button
              type="button"
              onClick={() => addSkill(group.id)}
              aria-label={`Adicionar skill em ${group.name}`}
              className="shrink-0 px-2.5 py-1 bg-accent text-white text-xs font-semibold rounded-lg hover:bg-accent/90 transition-colors flex items-center"
            >
              <Icon name="Plus" size={12} />
            </button>
          </div>
          {addErrors[group.id] && (
            <p className="text-[11px] font-medium text-danger">{addErrors[group.id]}</p>
          )}
        </div>
      ))}

      {/* Footer actions */}
      <div className="flex items-center gap-2 pt-1 flex-wrap">
        <button
          type="button"
          onClick={addGroup}
          className="flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent/80 transition-colors"
        >
          <Icon name="Plus" size={12} />
          Nova categoria
        </button>
        <span className="text-dark/20 select-none">·</span>
        <button
          type="button"
          onClick={handleSplitTechnicalSoft}
          title="Cria dois grupos: Técnicas e Comportamentais"
          className="flex items-center gap-1 text-xs font-semibold text-dark/40 hover:text-dark transition-colors"
        >
          <Icon name="Tag" size={12} />
          Técnicas / Soft
        </button>
        <span className="text-dark/20 select-none">·</span>
        <button
          type="button"
          onClick={onAiOrganize ?? handleAutoOrganize}
          disabled={aiOrganizing}
          className="flex items-center gap-1 text-xs font-semibold text-dark/40 hover:text-dark transition-colors disabled:opacity-50"
        >
          <Icon name={aiOrganizing ? 'Loader2' : 'Sparkles'} size={12} className={aiOrganizing ? 'animate-spin' : undefined} />
          {aiOrganizing ? 'Organizando...' : onAiOrganize ? 'Organizar com IA' : 'Por domínio'}
        </button>
      </div>

      {error && <p className="text-[11px] font-medium text-danger mt-1">{error}</p>}
    </div>
  );
}
