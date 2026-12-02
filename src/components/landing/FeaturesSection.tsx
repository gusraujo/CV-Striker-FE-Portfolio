'use client';

import React from 'react';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { ScrollReveal } from '@/components/shared/ScrollReveal';

const C = {
  hero:      '#6b4fff',
  secondary: '#2d8a78',
  minor:     '#2a1d6e',
};

function scoreColor(n: number) {
  if (n >= 80) return '#2d8a78';
  if (n >= 60) return '#6b4fff';
  return '#e11d48';
}

const T = {
  heading: '#2a1d6e',
  body:    '#6b5fa8',
  muted:   '#a899d4',
};

function FCard({ children, padding = 'p-6' }: { children: React.ReactNode; padding?: string }) {
  return (
    <div className={`h-full rounded-2xl ${padding}`} style={{
      background: '#ffffff',
      border: '1.5px solid #ddd9f2',
      boxShadow: '0 2px 10px rgba(107,79,255,0.06)',
    }}>
      {children}
    </div>
  );
}

/* ════════════════════════════════════════════
   Visualizações
════════════════════════════════════════════ */

function ScoreDimsVisual({ active }: { active: boolean }) {
  const dims = [
    { label: 'Skills técnicas',    score: 78 },
    { label: 'Experiência',        score: 91 },
    { label: 'Must-haves',         score: 44 },
    { label: 'Formação + idiomas', score: 85 },
  ];
  return (
    <div className="mt-2 space-y-3">
      {dims.map((d, i) => (
        <div key={d.label}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs" style={{ color: T.body }}>{d.label}</span>
            <span className="text-xs font-bold tabular-nums" style={{ color: scoreColor(d.score) }}>
              {d.score}
            </span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#e8e4f4' }}>
            <div
              className={`h-full rounded-full bar-animate${active ? ' bars-active' : ''}`}
              style={{ width: `${d.score}%`, background: scoreColor(d.score), animationDelay: `${0.08 + i * 0.13}s` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Dot({ color, hollow }: { color: string; hollow?: boolean }) {
  return (
    <span style={{
      display: 'inline-block', flexShrink: 0,
      width: 5, height: 5, borderRadius: '50%',
      background: hollow ? 'transparent' : color,
      border: hollow ? `1.5px solid ${color}` : 'none',
    }} />
  );
}

function KeywordSummaryVisual() {
  const found   = ['Python', 'React', 'TypeScript', 'SQL'];
  const partial = ['AWS', 'FastAPI'];
  const missing = ['Docker', 'CI/CD', 'Kubernetes'];
  const total   = found.length + partial.length + missing.length;

  return (
    <div className="mt-4">
      <div className="flex h-1.5 rounded-full overflow-hidden mb-3" style={{ gap: 2 }}>
        <div style={{ width: `${found.length / total * 100}%`,   background: '#2d8a78', borderRadius: '9999px' }} />
        <div style={{ width: `${partial.length / total * 100}%`, background: '#6b4fff', borderRadius: '9999px' }} />
        <div style={{ width: `${missing.length / total * 100}%`, background: '#e11d48', borderRadius: '9999px' }} />
      </div>
      <div className="flex items-center gap-4 mb-4" style={{ fontSize: '0.75rem', color: T.body }}>
        <span className="flex items-center gap-1.5"><Dot color="#2d8a78" />{found.length} presentes</span>
        <span className="flex items-center gap-1.5"><Dot color="#6b4fff" hollow />{partial.length} parciais</span>
        <span className="flex items-center gap-1.5"><Dot color="#e11d48" hollow />{missing.length} ausentes</span>
      </div>
      {/* Chips compactos */}
      <div className="flex flex-wrap gap-1.5">
        {found.map(k => (
          <span key={k} className="px-2 py-0.5 rounded-full text-xs" style={{ background: '#f0fdf8', color: T.body }}>
            {k}
          </span>
        ))}
        {partial.map(k => (
          <span key={k} className="px-2 py-0.5 rounded-full text-xs" style={{ background: '#ede9ff', color: T.body }}>
            {k}
          </span>
        ))}
        {missing.map(k => (
          <span key={k} className="px-2 py-0.5 rounded-full text-xs" style={{ background: '#fff1f2', color: T.muted, textDecoration: 'line-through' }}>
            {k}
          </span>
        ))}
      </div>
    </div>
  );
}

function CompatibilityVisual() {
  const rows = [
    { label: 'Senioridade', job: 'Pleno–Sênior', cv: 'Sênior', ok: true  },
    { label: 'Experiência', job: '5+ anos',       cv: '4 anos', ok: false },
    { label: 'Stack',       job: 'Node + Go',     cv: 'Node',   ok: false },
  ];
  return (
    <div className="mt-4 space-y-1.5">
      {rows.map(r => (
        <div key={r.label} className="grid items-center text-xs gap-1" style={{ gridTemplateColumns: '4rem 1fr 1.2rem 1fr' }}>
          <span style={{ color: T.muted, fontSize: '0.68rem', textAlign: 'right', paddingRight: '0.3rem' }}>
            {r.label}
          </span>
          <span className="px-2 py-0.5 rounded text-center truncate" style={{ background: '#ede9ff', color: T.body }}>
            {r.job}
          </span>
          <span className="text-center font-bold" style={{ color: T.muted, fontSize: '0.65rem' }}>
            {r.ok ? '=' : '≠'}
          </span>
          <span className="px-2 py-0.5 rounded text-center truncate" style={{
            background: r.ok ? '#f0fdf8' : '#fff1f2',
            color: T.body,
          }}>
            {r.cv}
          </span>
        </div>
      ))}
    </div>
  );
}

function DealBreakersVisual() {
  const items = [
    { ok: false, text: 'Inglês avançado (obrigatório)' },
    { ok: true,  text: '5+ anos de experiência'        },
    { ok: false, text: 'Certificação AWS'               },
  ];
  return (
    <div className="mt-4 space-y-1.5">
      {items.map(it => (
        <div key={it.text} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs"
          style={{ background: '#f5f4ff', color: T.body }}
        >
          <span className="font-bold shrink-0" style={{ color: it.ok ? '#2d8a78' : '#e11d48' }}>
            {it.ok ? '✓' : '✗'}
          </span>
          {it.text}
        </div>
      ))}
    </div>
  );
}

function HistoryVisual() {
  const rows = [
    { score: 89, label: 'Senior Dev · Netflix' },
    { score: 74, label: 'Eng. Backend · iFood' },
    { score: 61, label: 'Full Stack · Nubank'  },
  ];
  return (
    <div className="mt-4 space-y-2">
      {rows.map(r => (
        <div key={r.label} className="flex items-center gap-2 text-xs" style={{ color: T.body }}>
          <span className="font-bold tabular-nums shrink-0 px-1.5 py-0.5 rounded-md"
            style={{ background: `${scoreColor(r.score)}18`, color: scoreColor(r.score), fontSize: '0.7rem', minWidth: '2.2rem', textAlign: 'center' }}
          >
            {r.score}
          </span>
          <span className="truncate" style={{ opacity: 0.8 }}>{r.label}</span>
        </div>
      ))}
    </div>
  );
}

function OutdatedVisual() {
  return (
    <div className="mt-4 flex items-center gap-2.5">
      <div className="flex-1 px-2.5 py-2 rounded-lg" style={{ background: '#ede9ff' }}>
        <div className="text-xs font-semibold mb-0.5" style={{ color: T.heading }}>CV v1.2</div>
        <div style={{ fontSize: '0.68rem', color: T.muted }}>Análise jan/25</div>
      </div>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={T.muted} strokeWidth="2.5" strokeLinecap="round">
        <path d="M5 12h14M12 5l7 7-7 7"/>
      </svg>
      <div className="flex-1 px-2.5 py-2 rounded-lg" style={{ background: '#ede9ff' }}>
        <div className="text-xs font-semibold mb-0.5" style={{ color: T.heading }}>CV v1.5</div>
        <div style={{ fontSize: '0.68rem', color: T.body }}>Re-analisar agora</div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════
   Ícone
════════════════════════════════════════════ */
function CardIcon({ name, color, size = 38 }: { name: string; color: string; size?: number }) {
  const sp = {
    width: size * 0.47, height: size * 0.47,
    viewBox: '0 0 24 24', fill: 'none',
    stroke: '#fff', strokeWidth: 1.8,
    strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
  };
  const icons: Record<string, React.ReactElement> = {
    score: (
      <svg {...sp}>
        <line x1="18" y1="20" x2="18" y2="10"/>
        <line x1="12" y1="20" x2="12" y2="4"/>
        <line x1="6"  y1="20" x2="6"  y2="14"/>
        <line x1="2"  y1="20" x2="22" y2="20"/>
      </svg>
    ),
    tag: (
      <svg {...sp}>
        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
        <line x1="7" y1="7" x2="7.01" y2="7" strokeWidth={2.5}/>
      </svg>
    ),
    briefcase: (
      <svg {...sp}>
        <rect x="2" y="7" width="20" height="14" rx="2"/>
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
      </svg>
    ),
    alert: (
      <svg {...sp}>
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
        <line x1="12" y1="9"  x2="12"    y2="13"/>
        <line x1="12" y1="17" x2="12.01" y2="17"/>
      </svg>
    ),
    clock: (
      <svg {...sp}>
        <circle cx="12" cy="12" r="10"/>
        <polyline points="12 6 12 12 16 14"/>
      </svg>
    ),
    refresh: (
      <svg {...sp}>
        <polyline points="23 4 23 10 17 10"/>
        <path d="M20.49 15a9 9 0 1 1-.18-5"/>
      </svg>
    ),
  };
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      {icons[name]}
    </div>
  );
}

/* ════════════════════════════════════════════
   Section
════════════════════════════════════════════ */
export function FeaturesSection() {
  const { ref: sectionRef, isVisible: sectionVisible } = useScrollReveal({ threshold: 0.1 });

  return (
    <section id="features" ref={sectionRef} className="max-w-6xl mx-auto px-4 py-20 md:py-28">

      <ScrollReveal>
        <div className="text-center max-w-xl mx-auto mb-12 md:mb-16">
          <span className="text-xs font-bold uppercase tracking-widest mb-3 block" style={{ color: 'var(--color-accent)' }}>
            O que você recebe
          </span>
          <h2
            className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-3"
            style={{ fontFamily: 'var(--font-family-display)', color: T.heading, letterSpacing: '-0.025em' }}
          >
            Diagnóstico sem achismo
          </h2>
          <p className="text-base leading-relaxed" style={{ color: T.body }}>
            Cada score tem um motivo. Cada sugestão tem um dado concreto por trás.
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5">

        {/* ① Score por dimensão — hero */}
        <ScrollReveal delay={0} scale className="lg:col-span-7">
          <FCard>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <CardIcon name="score" color={C.hero} size={40} />
                <h3 className="text-lg font-bold" style={{ fontFamily: 'var(--font-family-display)', color: T.heading }}>
                  Score por dimensão
                </h3>
              </div>
              {/* Score total em destaque */}
              <div className="text-right shrink-0">
                <div className="text-3xl font-bold tabular-nums leading-none" style={{ color: C.hero }}>76</div>
                <div className="text-xs mt-0.5" style={{ color: T.muted }}>ATS score</div>
              </div>
            </div>
            <ScoreDimsVisual active={sectionVisible} />
          </FCard>
        </ScrollReveal>

        {/* ② Keywords */}
        <ScrollReveal delay={80} scale className="lg:col-span-5">
          <FCard>
            <div className="flex items-center gap-3 mb-1">
              <CardIcon name="tag" color={C.secondary} size={40} />
              <h3 className="text-lg font-bold" style={{ fontFamily: 'var(--font-family-display)', color: T.heading }}>
                Lista de keywords item a item
              </h3>
            </div>
            <KeywordSummaryVisual />
          </FCard>
        </ScrollReveal>

        {/* ③ Compatibilidade */}
        <ScrollReveal delay={160} scale className="lg:col-span-3">
          <FCard padding="p-4">
            <CardIcon name="briefcase" color={C.minor} size={34} />
            <h3 className="text-sm font-bold mt-3 mb-3" style={{ fontFamily: 'var(--font-family-display)', color: T.heading }}>
              Compatibilidade
            </h3>
            <CompatibilityVisual />
          </FCard>
        </ScrollReveal>

        {/* ④ Deal breakers */}
        <ScrollReveal delay={240} scale className="lg:col-span-3">
          <FCard padding="p-4">
            <CardIcon name="alert" color={C.minor} size={34} />
            <h3 className="text-sm font-bold mt-3 mb-3" style={{ fontFamily: 'var(--font-family-display)', color: T.heading }}>
              Deal breakers
            </h3>
            <DealBreakersVisual />
          </FCard>
        </ScrollReveal>

        {/* ⑤ Histórico */}
        <ScrollReveal delay={320} scale className="lg:col-span-3">
          <FCard padding="p-4">
            <CardIcon name="clock" color={C.minor} size={34} />
            <h3 className="text-sm font-bold mt-3 mb-3" style={{ fontFamily: 'var(--font-family-display)', color: T.heading }}>
              Histórico por vaga
            </h3>
            <HistoryVisual />
          </FCard>
        </ScrollReveal>

        {/* ⑥ CV desatualizado */}
        <ScrollReveal delay={400} scale className="lg:col-span-3">
          <FCard padding="p-4">
            <CardIcon name="refresh" color={C.minor} size={34} />
            <h3 className="text-sm font-bold mt-3 mb-3" style={{ fontFamily: 'var(--font-family-display)', color: T.heading }}>
              CV desatualizado
            </h3>
            <OutdatedVisual />
          </FCard>
        </ScrollReveal>

      </div>
    </section>
  );
}
