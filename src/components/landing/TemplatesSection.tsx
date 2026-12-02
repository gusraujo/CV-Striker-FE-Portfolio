'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { GradientText } from '@/components/shared/GradientText';
import {
  generateCvHtml,
  DEFAULT_SECTIONS,
  COLOR_THEMES,
  TEMPLATES,
  type TemplateId,
} from '@/lib/cvBuilder';
import type { ResumeVariant } from '@/lib/types';

const A4_W = 794;
const A4_H = 1123;

// ─── Dados de exemplo ─────────────────────────────────────────────────────────
const SAMPLE: ResumeVariant = {
  id: 'demo',
  matchId: '',
  personalInfo: {
    name: 'Marina Costa',
    email: 'marina.costa@example.com',
    phone: '+55 11 98765-4321',
    location: 'São Paulo, SP',
    linkedin: 'linkedin.com/in/marinacosta',
    github: '',
  },
  summary:
    'Product Designer com 7 anos transformando problemas complexos em produtos simples. Foco em design system, pesquisa e decisões guiadas por métricas.',
  skills: {
    technical: ['Figma', 'Design System', 'Pesquisa UX', 'Prototipação', 'Data-Informed', 'Liderança'],
    soft: ['Comunicação', 'Resolução de Problemas', 'Pensamento crítico'],
  },
  experiences: [
    {
      company: 'Nubank',
      role: 'Senior Product Designer',
      startMonth: 'Jan', startYear: '2021',
      endMonth: '', endYear: 'atual',
      description: [
        'Liderou o redesign do app de cartões, com +10% de adoção',
        'Construiu o design system usado por 40+ devs e 9 squads',
      ],
      technologies: ['Figma', 'Storybook'],
    },
    {
      company: 'iFood',
      role: 'Product Designer',
      startMonth: 'Mar', startYear: '2019',
      endMonth: 'Dez', endYear: '2020',
      description: [
        'Reduziu o tempo de checkout em 32% após pesquisas com usuários',
        'Conduziu 60+ entrevistas e testes de usabilidade',
      ],
      technologies: ['Figma', 'Maze'],
    },
    {
      company: 'UI Station',
      role: 'UI Designer',
      startMonth: 'Jun', startYear: '2017',
      endMonth: 'Fev', endYear: '2019',
      description: [
        'Criou biblioteca de componentes usada em 5 produtos',
      ],
      technologies: ['Sketch', 'InVision'],
    },
  ],
  education: [
    {
      institution: '80 Station',
      degree: 'Graduação em Design',
      fieldOfStudy: 'Design Digital',
      startMonth: '', startYear: '2014',
      endMonth: '', endYear: '2018',
    },
  ],
  certifications: ['Google UX Design Certificate', 'Interaction Design Foundation'],
  awards: [],
  languages: [
    { name: 'Português', level: 'NATIVO' },
    { name: 'Inglês', level: 'FLUENTE' },
    { name: 'Espanhol', level: 'INTERMEDIARIO' },
  ],
  projects: [],
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

// ─── Metadados dos templates ──────────────────────────────────────────────────
type Category = 'Todos' | 'Minimalista' | 'Moderno' | 'Formal';

const META: Record<TemplateId, { category: Category; badge?: string; badgeStyle?: 'accent' | 'green' | 'orange' }> = {
  ats:       { category: 'Minimalista', badge: 'Mais usado', badgeStyle: 'accent' },
  minimal:   { category: 'Minimalista' },
  classic:   { category: 'Formal' },
  executive: { category: 'Formal' },
  modern:    { category: 'Moderno', badge: 'Popular', badgeStyle: 'orange' },
  tech:      { category: 'Moderno' },
  europass:  { category: 'Formal', badge: 'ATS aprovado', badgeStyle: 'green' },
};

const CATEGORIES: Category[] = ['Todos', 'Minimalista', 'Moderno', 'Formal'];

const BADGE_COLORS = {
  accent: { bg: 'rgba(107,79,255,0.15)', color: '#6b4fff', border: 'rgba(107,79,255,0.3)' },
  green:  { bg: 'rgba(47,174,102,0.15)', color: '#2fae66', border: 'rgba(47,174,102,0.3)' },
  orange: { bg: 'rgba(217,146,26,0.15)', color: '#d9921a', border: 'rgba(217,146,26,0.3)' },
};

// ─── Escalas ─────────────────────────────────────────────────────────────────

// Preview escalado que se adapta à largura real do container.
// Usa iframe com srcDoc: o HTML dos templates traz <style> com reset global
// (*{margin:0;padding:0}) que, injetado direto no DOM, vazava para a página
// inteira e zerava os espaçamentos do Tailwind. O iframe isola esse CSS.
function ScaledCvPreview({
  html,
  scale: fixedScale,
  zoom = 1,
  focus = { x: 0.5, y: 0.5 },
}: {
  html: string;
  scale?: number;
  zoom?: number;
  focus?: { x: number; y: number };
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(fixedScale ?? 0);

  useEffect(() => {
    if (fixedScale) return;
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setScale(entry.contentRect.width / A4_W);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fixedScale]);

  // Pan estilo lupa: a região sob o mouse é levada ao centro do card.
  // Origin fixa em top-left + translate único — mudar transform-origin a cada
  // mousemove causa saltos, translate transiciona suave como um valor só.
  const S = scale * zoom;
  const W = scale * A4_W;
  const H = scale * A4_H;
  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  const tx = clamp(W * 0.5 - S * A4_W * focus.x, W - S * A4_W, 0);
  const ty = clamp(H * 0.5 - S * A4_H * focus.y, H - S * A4_H, 0);

  return (
    <div ref={ref} aria-hidden className="absolute inset-0" style={{ contain: 'strict' }}>
      {scale > 0 && (
        <iframe
          srcDoc={html}
          title="Pré-visualização do template"
          tabIndex={-1}
          loading="lazy"
          scrolling="no"
          style={{
            width: A4_W,
            height: A4_H,
            border: 'none',
            display: 'block',
            background: '#fff',
            transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${S})`,
            transformOrigin: 'top left',
            pointerEvents: 'none',
            transition: zoom === 1 ? 'transform 0.35s ease' : 'transform 0.15s ease-out',
          }}
        />
      )}
    </div>
  );
}

// ─── Componente ──────────────────────────────────────────────────────────────
export function TemplatesSection() {
  const router = useRouter();
  const [selected, setSelected] = useState<TemplateId>('ats');
  const [category, setCategory] = useState<Category>('Todos');
  const [hovered, setHovered] = useState<TemplateId | null>(null);
  const [largeZoom, setLargeZoom] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const captureMousePos = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const defaultColor = COLOR_THEMES[0];

  // Gera o HTML de todos os templates uma única vez.
  // A barra "Clique em Imprimir…" faz sentido no fluxo de PDF, não num preview.
  const htmlMap = useMemo(() => {
    const map = {} as Record<TemplateId, string>;
    for (const t of TEMPLATES) {
      map[t.id] = generateCvHtml(SAMPLE, t.id, defaultColor, DEFAULT_SECTIONS, [], 'PT_BR')
        .replace('</head>', '<style>.print-notice{display:none!important}</style></head>');
    }
    return map;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = TEMPLATES.filter(
    (t) => category === 'Todos' || META[t.id].category === category,
  );

  // Mantém o preview grande sincronizado com o grid: se o template selecionado
  // sair do filtro, seleciona o primeiro da categoria.
  const handleCategory = (cat: Category) => {
    setCategory(cat);
    const list = TEMPLATES.filter((t) => cat === 'Todos' || META[t.id].category === cat);
    if (list.length > 0 && !list.some((t) => t.id === selected)) {
      setSelected(list[0].id);
    }
  };

  const selectedMeta = META[selected];

  return (
    <section
      className="relative overflow-hidden"
      style={{
        backgroundImage: 'linear-gradient(to right, rgba(107,79,255,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(107,79,255,0.07) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    >
    <div className="max-w-6xl mx-auto px-4 py-20 md:py-28">

      {/* Header */}
      <ScrollReveal>
        <div className="max-w-2xl mb-10 md:mb-14">
          <span className="text-xs font-bold uppercase tracking-widest text-accent mb-3 block">
            Modelos
          </span>
          <h2
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-dark mb-4 leading-tight"
            style={{ fontFamily: 'var(--font-family-display)' }}
          >
            Escolha o template.<br />
            <GradientText>Veja seu CV pronto na hora.</GradientText>
          </h2>
          <p className="text-dark/55 text-base leading-relaxed max-w-lg">
            {TEMPLATES.length} modelos otimizados para ATS. Troque sem perder nenhum conteúdo.
          </p>
        </div>
      </ScrollReveal>

      {/* Layout: preview grande + grid */}
      <div className="flex flex-col lg:flex-row gap-8 lg:items-start">

        {/* ── Preview grande do template selecionado ── */}
        <ScrollReveal className="w-full max-w-[413px] mx-auto lg:mx-0 shrink-0">
          <div className="flex flex-col gap-4 w-full">

            {/* Frame do preview */}
            <div
              className="rounded-2xl overflow-hidden bg-white w-full"
              style={{
                aspectRatio: `${A4_W}/${A4_H}`,
                boxShadow: largeZoom
                  ? '0 28px 72px rgba(107,79,255,0.28), 0 8px 32px rgba(0,0,0,0.16)'
                  : '0 20px 60px rgba(107,79,255,0.18), 0 6px 24px rgba(0,0,0,0.12)',
                border: largeZoom ? '1.5px solid rgba(107,79,255,0.5)' : '1.5px solid rgba(107,79,255,0.25)',
                position: 'relative',
                cursor: largeZoom ? 'crosshair' : 'zoom-in',
                transition: 'box-shadow 0.25s ease, border-color 0.25s ease',
              }}
              onMouseEnter={(e) => { captureMousePos(e); setLargeZoom(true); }}
              onMouseLeave={() => setLargeZoom(false)}
              onMouseMove={captureMousePos}
            >
              {/* key={selected} remonta o wrapper para o fade ao trocar template */}
              <div key={selected} className="absolute inset-0 tpl-preview-in">
                <ScaledCvPreview
                  html={htmlMap[selected]}
                  zoom={largeZoom ? 1.75 : 1}
                  focus={largeZoom ? { x: mousePos.x / 100, y: mousePos.y / 100 } : { x: 0.5, y: 0.5 }}
                />
              </div>
            </div>

            {/* Info do template selecionado */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-dark text-sm">
                  {TEMPLATES.find((t) => t.id === selected)?.label}
                </p>
                <p className="text-xs text-muted">{selectedMeta.category}</p>
              </div>
              <button
                onClick={() => router.push('/login?tab=register')}
                className="text-xs font-bold px-4 py-2 rounded-xl transition-all hover:-translate-y-px"
                style={{ background: 'linear-gradient(135deg, #6b4fff, #a855f7)', color: '#fff' }}
              >
                Usar este modelo →
              </button>
            </div>
          </div>
        </ScrollReveal>

        {/* ── Filtros + grid de thumbnails ── */}
        <div className="flex-1 min-w-0">

          {/* Filtros */}
          <div className="flex flex-wrap gap-2 mb-6">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategory(cat)}
                aria-pressed={category === cat}
                className="px-4 py-1.5 rounded-full text-sm font-semibold transition-all duration-150"
                style={
                  category === cat
                    ? { background: 'var(--color-accent)', color: '#fff' }
                    : {
                        background: 'var(--color-surface)',
                        color: 'var(--color-muted)',
                        border: '1px solid var(--color-border)',
                      }
                }
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filtered.map((tpl, idx) => {
              const meta = META[tpl.id];
              const isSelected = selected === tpl.id;
              const isHov = hovered === tpl.id;
              const badgeColors = meta.badgeStyle ? BADGE_COLORS[meta.badgeStyle] : null;

              return (
                <ScrollReveal key={tpl.id} delay={idx * 40}>
                  <button
                    className="w-full text-left group"
                    onClick={() => setSelected(tpl.id)}
                    onMouseEnter={() => setHovered(tpl.id)}
                    onMouseLeave={() => setHovered(null)}
                    aria-pressed={isSelected}
                    aria-label={`Selecionar template ${tpl.label}`}
                  >
                    {/* Thumbnail */}
                    <div
                      className="relative rounded-xl overflow-hidden transition-all duration-200 bg-white"
                      style={{
                        width: '100%',
                        aspectRatio: `${A4_W}/${A4_H}`,
                        boxShadow: isSelected
                          ? '0 8px 32px rgba(107,79,255,0.30), 0 2px 8px rgba(0,0,0,0.10)'
                          : isHov
                          ? '0 6px 24px rgba(107,79,255,0.18), 0 2px 8px rgba(0,0,0,0.08)'
                          : '0 2px 12px rgba(107,79,255,0.08), 0 1px 4px rgba(0,0,0,0.05)',
                        border: isSelected
                          ? '2px solid var(--color-accent)'
                          : '1.5px solid var(--color-border)',
                        transform: isHov && !isSelected ? 'translateY(-2px)' : 'none',
                      }}
                    >
                      <ScaledCvPreview html={htmlMap[tpl.id]} />

                      {/* Overlay no hover (apenas não selecionados) */}
                      <div
                        aria-hidden
                        className="absolute inset-0 z-10 flex items-end justify-center pb-3 transition-opacity duration-200 pointer-events-none"
                        style={{
                          opacity: isHov && !isSelected ? 1 : 0,
                          background: 'linear-gradient(to top, rgba(36,22,75,0.35), transparent 45%)',
                        }}
                      >
                        <span
                          className="text-[11px] font-bold px-3 py-1 rounded-full"
                          style={{ background: 'rgba(255,255,255,0.92)', color: '#6b4fff' }}
                        >
                          Ver no preview
                        </span>
                      </div>

                      {/* Badge */}
                      {meta.badge && badgeColors && (
                        <span
                          className="absolute top-1.5 left-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full z-10"
                          style={{
                            background: badgeColors.bg,
                            color: badgeColors.color,
                            border: `1px solid ${badgeColors.border}`,
                            backdropFilter: 'blur(4px)',
                          }}
                        >
                          {meta.badge}
                        </span>
                      )}

                      {/* Selected checkmark */}
                      {isSelected && (
                        <div
                          className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center z-10"
                          style={{ background: 'var(--color-accent)' }}
                        >
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                            <polyline points="2 6 5 9 10 3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Label */}
                    <div className="mt-2 px-0.5">
                      <p className={`text-xs font-semibold leading-snug ${isSelected ? 'text-accent' : 'text-dark'}`}>
                        {tpl.label}
                      </p>
                      <p className="text-[11px] text-muted">{meta.category}</p>
                    </div>
                  </button>
                </ScrollReveal>
              );
            })}
          </div>

          {/* CTA mobile */}
          <div className="lg:hidden mt-6 flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <button
              onClick={() => router.push('/login?tab=register')}
              className="px-6 py-3 rounded-xl text-sm font-semibold transition-all hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(135deg, #6b4fff, #a855f7)', color: '#fff' }}
            >
              Criar currículo grátis
            </button>
            <p className="text-sm text-muted">Troque de template a qualquer momento.</p>
          </div>
        </div>
      </div>

      {/* CTA desktop */}
      <ScrollReveal delay={150}>
        <div className="hidden lg:flex items-center gap-4 mt-10">
          <button
            onClick={() => router.push('/login?tab=register')}
            className="px-6 py-3 rounded-xl text-sm font-semibold transition-all hover:-translate-y-0.5"
            style={{ background: 'linear-gradient(135deg, #6b4fff, #a855f7)', color: '#fff' }}
          >
            Criar currículo grátis
          </button>
          <p className="text-sm text-muted">
            Troque de template a qualquer momento sem perder o conteúdo.
          </p>
        </div>
      </ScrollReveal>

    </div>

    </section>
  );
}
