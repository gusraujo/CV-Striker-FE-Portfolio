export interface SourceMeta {
  label: string;
  /** Hex color para elementos com inline style */
  color: string;
  /** Hex background para elementos com inline style */
  bg: string;
  /** Classes Tailwind para badges públicos (pill colorido) */
  badge: string;
}

export const JOB_SOURCE_META: Record<string, SourceMeta> = {
  linkedin:  { label: 'LinkedIn',   color: '#0a66c2', bg: '#e8f0f9', badge: 'bg-blue-100 text-blue-700' },
  gupy:      { label: 'Gupy',       color: '#6b0fd4', bg: '#f3eeff', badge: 'bg-purple-100 text-purple-700' },
  infojobs:  { label: 'InfoJobs',   color: '#e65c00', bg: '#fff0e6', badge: 'bg-sky-100 text-sky-700' },
  vagas:     { label: 'Vagas.com',  color: '#1a73e8', bg: '#e8f0fe', badge: 'bg-orange-100 text-orange-700' },
  arbeitnow: { label: 'Arbeitnow',  color: '#2d9970', bg: '#e6f7f0', badge: 'bg-emerald-100 text-emerald-700' },
  remotive:  { label: 'Remotive',   color: '#4a90d9', bg: '#eaf3fb', badge: 'bg-teal-100 text-teal-700' },
  remoteok:  { label: 'RemoteOK',   color: '#da552f', bg: '#fdf0ec', badge: 'bg-green-100 text-green-700' },
  greenhouse: { label: 'Greenhouse', color: '#3db843', bg: '#edf7ee', badge: 'bg-green-100 text-green-700' },
  ashby:      { label: 'Ashby',      color: '#1a1a2e', bg: '#f0f0f5', badge: 'bg-gray-100 text-gray-700' },
  lever:      { label: 'Lever',      color: '#00b3a4', bg: '#e5f7f6', badge: 'bg-teal-100 text-teal-700' },
  himalayas:  { label: 'Himalayas',  color: '#7c3aed', bg: '#f3eeff', badge: 'bg-violet-100 text-violet-700' },
  demo:       { label: 'Demo',       color: '#62568f', bg: '#efeafb', badge: 'bg-surface-muted text-muted' },
};

const FALLBACK: SourceMeta = { label: '', color: '#62568f', bg: '#ede9ff', badge: 'bg-surface-muted text-muted' };

export function getSourceMeta(source: string): SourceMeta {
  const key = source.toLowerCase().replace(/[.\s]/g, '').replace('vagascom', 'vagas');
  const meta = JOB_SOURCE_META[key] ?? FALLBACK;
  return meta.label ? meta : { ...meta, label: source };
}
