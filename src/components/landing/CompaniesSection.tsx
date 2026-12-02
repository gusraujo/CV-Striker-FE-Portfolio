'use client';

import { Icon, IconName } from '@/components/shared/Icon';

type FeatureColor = 'accent' | 'sky' | 'emerald' | 'amber' | 'rose' | 'slate';

const COLOR_MAP: Record<FeatureColor, { bg: string; icon: string }> = {
  accent:  { bg: 'bg-accent/10',    icon: 'text-accent' },
  sky:     { bg: 'bg-sky-100',      icon: 'text-sky-500' },
  emerald: { bg: 'bg-emerald-100',  icon: 'text-emerald-600' },
  amber:   { bg: 'bg-amber-100',    icon: 'text-amber-500' },
  rose:    { bg: 'bg-rose-100',     icon: 'text-rose-500' },
  slate:   { bg: 'bg-slate-100',    icon: 'text-slate-500' },
};

const FEATURES: { icon: IconName; label: string; color: FeatureColor }[] = [
  { icon: 'Zap',           label: 'Score ATS instantâneo',              color: 'accent'  },
  { icon: 'Search',        label: 'Keywords que faltam no currículo',   color: 'sky'     },
  { icon: 'Sparkles',      label: 'Reescrita por IA para cada vaga',    color: 'accent'  },
  { icon: 'FileDown',      label: 'CV em PDF pronto para enviar',       color: 'emerald' },
  { icon: 'Briefcase',     label: 'Busca de vagas compatíveis',         color: 'amber'   },
  { icon: 'History',       label: 'Histórico de evolução de score',     color: 'slate'   },
  { icon: 'Linkedin',      label: 'Diagnóstico de perfil LinkedIn',     color: 'sky'     },
  { icon: 'Target',        label: 'Sugestões priorizadas por impacto',  color: 'rose'    },
  { icon: 'ClipboardList', label: 'Comparativo antes e depois',         color: 'emerald' },
  { icon: 'FolderOpen',    label: 'Múltiplos currículos salvos',        color: 'accent'  },
  { icon: 'Trophy',        label: 'Ranking de skills por vaga',         color: 'amber'   },
  { icon: 'BarChart2',     label: 'Métricas de progresso ao longo do tempo', color: 'slate' },
];

function FeatureChip({ icon, label, color }: { icon: IconName; label: string; color: FeatureColor }) {
  const c = COLOR_MAP[color];
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 mx-4 rounded-full border border-border/70 bg-white px-4 py-2 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${c.bg}`}>
        <Icon name={icon} size={13} strokeWidth={2.2} className={c.icon} />
      </span>
      <span className="text-sm font-semibold text-dark/75 whitespace-nowrap">{label}</span>
    </span>
  );
}

function Dot() {
  return <span className="mx-1 h-1 w-1 shrink-0 rounded-full bg-border" aria-hidden />;
}

export function CompaniesSection() {
  const items = [...FEATURES, ...FEATURES, ...FEATURES, ...FEATURES];

  return (
    <section className="py-10 md:py-14 overflow-hidden border-y border-border/60 bg-surface/50">
      <div className="relative">
        {/* Fade edges */}
        <div
          className="absolute left-0 top-0 bottom-0 w-24 z-10 pointer-events-none"
          style={{ background: 'linear-gradient(to right, var(--color-bg, #faf6f0), transparent)' }}
        />
        <div
          className="absolute right-0 top-0 bottom-0 w-24 z-10 pointer-events-none"
          style={{ background: 'linear-gradient(to left, var(--color-bg, #faf6f0), transparent)' }}
        />

        <div
          className="flex items-center animate-scroll-left"
          style={{ width: 'max-content', minWidth: 'max-content', animationDuration: '140s' }}
          aria-label="Funcionalidades do CV Striker"
        >
          {items.map((f, i) => (
            <span key={i} className="inline-flex items-center">
              <FeatureChip icon={f.icon} label={f.label} color={f.color} />
              <Dot />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
