'use client';

const AVATAR_PALETTE = [
  '#6b4ff5', '#e65c00', '#0a66c2', '#2d9970',
  '#1a73e8', '#da552f', '#4a90d9', '#6b0fd4', '#c05621',
];

interface CompanyAvatarProps {
  company: string;
  size?: 'sm' | 'md';
}

export function CompanyAvatar({ company, size = 'md' }: CompanyAvatarProps) {
  const name = company?.trim() || '?';
  const initials = name.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || '?';
  const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_PALETTE.length;
  const sizeClass = size === 'sm' ? 'w-9 h-9 text-xs' : 'w-10 h-10 text-xs';

  return (
    <div
      style={{ background: AVATAR_PALETTE[idx] }}
      className={`${sizeClass} rounded-xl flex items-center justify-center text-white font-black shrink-0 select-none`}
    >
      {initials}
    </div>
  );
}
