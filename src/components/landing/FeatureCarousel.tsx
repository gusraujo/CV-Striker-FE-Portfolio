'use client';

import React, { useState, useRef, useCallback, useEffect, CSSProperties } from 'react';

/* ─── Utilities ──────────────────────────────────────────────────── */
const wrapN = (i: number, n: number) => ((i % n) + n) % n;

function getOffset(idx: number, active: number, n: number): number {
  const raw = ((idx - active) % n + n) % n;
  return raw > Math.floor(n / 2) ? raw - n : raw;
}

/* ─── Slide position styles ──────────────────────────────────────── */
const NEAR = 310;
const FAR  = 600;

function getSlideStyle(offset: number): CSSProperties {
  const T = 'transform 0.65s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.5s ease';
  const base: CSSProperties = { gridRow: 1, gridColumn: '1 / -1', transition: T };

  if (offset === 0)  return { ...base, transform: 'translateX(0px) rotateY(0deg) scale(1)',             opacity: 1,    zIndex: 10 };
  if (offset === 1)  return { ...base, transform: `translateX(${NEAR}px) rotateY(-14deg) scale(0.82)`,  opacity: 0.82, zIndex: 5  };
  if (offset === -1) return { ...base, transform: `translateX(-${NEAR}px) rotateY(14deg) scale(0.82)`,  opacity: 0.82, zIndex: 5  };
  if (offset === 2)  return { ...base, transform: `translateX(${FAR}px) rotateY(-35deg) scale(0.65)`,   opacity: 0,   zIndex: 1, pointerEvents: 'none' };
  if (offset === -2) return { ...base, transform: `translateX(-${FAR}px) rotateY(35deg) scale(0.65)`,   opacity: 0,   zIndex: 1, pointerEvents: 'none' };
  return { ...base, transform: 'scale(0)', opacity: 0, zIndex: 0, pointerEvents: 'none', transition: 'none' };
}

/* ─── Score color helper ─────────────────────────────────────────── */
const sc = (n: number) => n >= 80 ? '#2d8a78' : n >= 60 ? '#6b4fff' : '#e11d48';

/* ─── Mini Visuals ───────────────────────────────────────────────── */

function ScoreVisual() {
  const r = 44, circ = 2 * Math.PI * r, score = 76;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <div style={{ position: 'relative', width: 96, height: 96, flexShrink: 0 }}>
          <svg width="96" height="96" viewBox="0 0 96 96">
            <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(107,79,255,0.12)" strokeWidth="9" />
            <circle cx="48" cy="48" r={r} fill="none" stroke="#6b4fff" strokeWidth="9"
              strokeDasharray={`${(score / 100) * circ} ${circ}`}
              strokeLinecap="round" transform="rotate(-90 48 48)"
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.35rem', color: '#2a1d6e', lineHeight: 1 }}>{score}</span>
            <span style={{ fontSize: '0.58rem', color: '#a899d4', marginTop: 2 }}>ATS score</span>
          </div>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 9 }}>
          {[
            { label: 'Skills técnicas', v: 78, c: '#6b4fff' },
            { label: 'Experiência',     v: 91, c: '#2d8a78' },
            { label: 'Must-haves',      v: 44, c: '#e11d48' },
            { label: 'Formação',        v: 85, c: '#2d8a78' },
          ].map(d => (
            <div key={d.label}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontSize: '0.66rem', color: '#62568f' }}>{d.label}</span>
                <span style={{ fontSize: '0.66rem', fontWeight: 700, color: d.c }}>{d.v}</span>
              </div>
              <div style={{ height: 4, borderRadius: 9999, background: 'rgba(107,79,255,0.08)' }}>
                <div style={{ width: `${d.v}%`, height: '100%', background: d.c, borderRadius: 9999 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ padding: '7px 10px', borderRadius: 10, background: 'rgba(229,57,53,0.06)', fontSize: '0.68rem', color: '#e11d48', fontWeight: 500 }}>
        Must-haves com 44pts — revise os requisitos obrigatórios
      </div>
    </div>
  );
}

function KeywordsVisual() {
  const found   = ['Python', 'React', 'TypeScript', 'SQL'];
  const missing = ['Docker', 'CI/CD', 'Kubernetes'];
  const total   = found.length + 1 + missing.length;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ height: 6, borderRadius: 9999, display: 'flex', gap: 2 }}>
        <div style={{ width: `${(found.length / total) * 100}%`, background: '#2d8a78', borderRadius: 9999 }} />
        <div style={{ width: `${(1 / total) * 100}%`, background: '#6b4fff', borderRadius: 9999 }} />
        <div style={{ width: `${(missing.length / total) * 100}%`, background: '#e11d48', borderRadius: 9999 }} />
      </div>
      <div style={{ display: 'flex', gap: 14, fontSize: '0.66rem' }}>
        <span style={{ color: '#2d8a78', fontWeight: 600 }}>{found.length} presentes</span>
        <span style={{ color: '#6b4fff', fontWeight: 600 }}>1 parcial</span>
        <span style={{ color: '#e11d48', fontWeight: 600 }}>{missing.length} ausentes</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px 10px', marginTop: 2 }}>
        <div>
          <div style={{ fontSize: '0.58rem', color: '#2d8a78', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Presentes</div>
          {found.map(k => (
            <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.7rem', color: '#2a1d6e', padding: '1.5px 0' }}>
              <span style={{ color: '#2d8a78', fontWeight: 700, fontSize: '0.6rem' }}>✓</span>{k}
            </div>
          ))}
        </div>
        <div>
          <div style={{ fontSize: '0.58rem', color: '#e11d48', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Ausentes</div>
          {missing.map(k => (
            <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.7rem', color: '#62568f', padding: '1.5px 0', textDecoration: 'line-through' }}>
              <span style={{ color: '#e11d48', fontWeight: 700, fontSize: '0.6rem' }}>✗</span>{k}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RewriteVisual() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ borderRadius: 11, padding: '9px 11px', background: 'rgba(229,57,53,0.05)', border: '1px solid rgba(229,57,53,0.12)' }}>
        <div style={{ fontSize: '0.58rem', fontWeight: 700, color: '#e11d48', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Antes</div>
        <p style={{ fontSize: '0.71rem', color: '#62568f', lineHeight: 1.55, margin: 0 }}>
          Trabalhei com desenvolvimento de sistemas e participei de projetos da empresa.
        </p>
      </div>
      <div style={{ borderRadius: 11, padding: '9px 11px', background: 'rgba(107,79,255,0.05)', border: '1px solid rgba(107,79,255,0.18)' }}>
        <div style={{ fontSize: '0.58rem', fontWeight: 700, color: '#6b4fff', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Depois</div>
        <p style={{ fontSize: '0.71rem', color: '#2a1d6e', lineHeight: 1.55, margin: 0 }}>
          Desenvolvi{' '}
          <mark style={{ background: 'rgba(107,79,255,0.15)', color: '#6b4fff', borderRadius: 3, padding: '0 3px', fontWeight: 600 }}>APIs REST</mark>
          {' '}com{' '}
          <mark style={{ background: 'rgba(107,79,255,0.15)', color: '#6b4fff', borderRadius: 3, padding: '0 3px', fontWeight: 600 }}>Node.js</mark>
          {' '}e{' '}
          <mark style={{ background: 'rgba(107,79,255,0.15)', color: '#6b4fff', borderRadius: 3, padding: '0 3px', fontWeight: 600 }}>TypeScript</mark>
          , reduzindo latência em 40%.
        </p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.67rem', color: '#7b35b0', fontWeight: 500 }}>
        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
          <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
        </svg>
        Sem adicionar experiências que você não tem
      </div>
    </div>
  );
}

function HistoryVisual() {
  const entries = [
    { score: 89, label: 'Senior Dev · Netflix', delta: '+12', date: 'hoje'   },
    { score: 74, label: 'Backend Eng · iFood',  delta: '+8',  date: '3 dias' },
    { score: 61, label: 'Full Stack · Nubank',  delta: null,  date: '1 sem'  },
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <svg width="100%" height="38" viewBox="0 0 260 38" preserveAspectRatio="none">
        <defs>
          <linearGradient id="hv-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2d8a78" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2d8a78" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M20 32 L130 19 L240 6 L240 38 L20 38 Z" fill="url(#hv-g)" />
        <polyline points="20,32 130,19 240,6" fill="none" stroke="#2d8a78" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {([[20, 32], [130, 19], [240, 6]] as [number, number][]).map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={3.5} fill="#fff" stroke="#2d8a78" strokeWidth="2" />
        ))}
      </svg>
      {entries.map(e => (
        <div key={e.label} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '5px 7px', borderRadius: 8, background: 'rgba(107,79,255,0.04)' }}>
          <span style={{ fontWeight: 700, fontSize: '0.66rem', padding: '2px 7px', borderRadius: 6, background: `${sc(e.score)}1a`, color: sc(e.score), minWidth: '1.9rem', textAlign: 'center' }}>
            {e.score}
          </span>
          <span style={{ flex: 1, fontSize: '0.7rem', color: '#62568f', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.label}</span>
          {e.delta && <span style={{ fontSize: '0.62rem', color: '#2d8a78', fontWeight: 600 }}>{e.delta}</span>}
          <span style={{ fontSize: '0.62rem', color: '#a899d4' }}>{e.date}</span>
        </div>
      ))}
    </div>
  );
}

function BuilderVisual() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      <div style={{ padding: '8px 10px', borderRadius: 11, background: 'rgba(47,174,102,0.08)', border: '1px solid rgba(47,174,102,0.18)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 5 }}>
          <span style={{ fontSize: '0.58rem', color: '#2fae66', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Variante por vaga</span>
          <span style={{ fontSize: '0.62rem', color: '#2fae66', fontWeight: 800 }}>+24 pts</span>
        </div>
        <p style={{ fontSize: '0.68rem', color: '#62568f', lineHeight: 1.45, margin: 0 }}>
          Editor revisável, impacto por seção e PDF pronto para baixar.
        </p>
      </div>
      {[
        { label: 'Base',                 value: 'Currículo principal',           active: false },
        { label: 'Vaga analisada',       value: 'Frontend React Sênior',         active: true  },
        { label: 'Entrega',              value: 'Versão revisável em PDF',       active: false },
      ].map((f, i) => (
        <div key={i}>
          <div style={{ fontSize: '0.62rem', color: '#a899d4', marginBottom: 3, fontWeight: 500 }}>{f.label}</div>
          <div style={{
            fontSize: '0.71rem', padding: '6px 9px', borderRadius: 8,
            background: '#fff',
            border: `1.5px solid ${f.active ? 'rgba(107,79,255,0.4)' : '#e8e4f4'}`,
            color: '#2a1d6e',
            fontWeight: f.active ? 600 : 400,
            boxShadow: f.active ? '0 0 0 3px rgba(107,79,255,0.07)' : 'none',
          }}>
            {f.value}
          </div>
        </div>
      ))}
      <div style={{ marginTop: 2 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.66rem', marginBottom: 4 }}>
          <span style={{ color: '#62568f' }}>Impacto estimado no score</span>
          <span style={{ color: '#2fae66', fontWeight: 700 }}>+24 pts</span>
        </div>
        <div style={{ height: 4, borderRadius: 9999, background: 'rgba(47,174,102,0.12)' }}>
          <div style={{ width: '76%', height: '100%', background: '#2fae66', borderRadius: 9999 }} />
        </div>
      </div>
    </div>
  );
}

function MatchVisual() {
  const r = 40, circ = 2 * Math.PI * r, match = 82;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ position: 'relative', width: 90, height: 90, flexShrink: 0 }}>
          <svg width="90" height="90" viewBox="0 0 90 90">
            <circle cx="45" cy="45" r={r} fill="none" stroke="rgba(45,138,120,0.12)" strokeWidth="9" />
            <circle cx="45" cy="45" r={r} fill="none" stroke="#2d8a78" strokeWidth="9"
              strokeDasharray={`${(match / 100) * circ} ${circ}`}
              strokeLinecap="round" transform="rotate(-90 45 45)"
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.2rem', color: '#2d8a78', lineHeight: 1 }}>{match}%</span>
            <span style={{ fontSize: '0.57rem', color: '#a899d4', marginTop: 2 }}>match</span>
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '0.62rem', color: '#a899d4', marginBottom: 7, fontWeight: 500 }}>Compatibilidade com a vaga</div>
          {[
            { label: 'Senioridade',     ok: true  },
            { label: 'Stack técnica',   ok: false },
            { label: 'Idioma (inglês)', ok: true  },
          ].map(c => (
            <div key={c.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0', borderBottom: '1px solid rgba(107,79,255,0.06)', fontSize: '0.7rem' }}>
              <span style={{ color: '#62568f' }}>{c.label}</span>
              <span style={{ color: c.ok ? '#2d8a78' : '#e11d48', fontWeight: 700 }}>{c.ok ? '✓' : '✗'}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ padding: '7px 10px', borderRadius: 10, background: 'rgba(229,57,53,0.06)', fontSize: '0.68rem', color: '#e11d48', fontWeight: 500 }}>
        Stack diverge: vaga pede Go, seu CV tem só Node.js
      </div>
    </div>
  );
}

function LinkedInVisual() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      <div style={{ borderRadius: 11, padding: '9px 11px', background: 'rgba(229,57,53,0.05)', border: '1px solid rgba(229,57,53,0.12)' }}>
        <div style={{ fontSize: '0.58rem', fontWeight: 700, color: '#e11d48', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Headline atual</div>
        <p style={{ fontSize: '0.71rem', color: '#62568f', lineHeight: 1.55, margin: 0 }}>
          Desenvolvedor de Software | React
        </p>
      </div>
      <div style={{ borderRadius: 11, padding: '9px 11px', background: 'rgba(10,102,194,0.05)', border: '1px solid rgba(10,102,194,0.22)' }}>
        <div style={{ fontSize: '0.58rem', fontWeight: 700, color: '#0a66c2', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Headline otimizada</div>
        <p style={{ fontSize: '0.71rem', color: '#2a1d6e', lineHeight: 1.55, margin: 0 }}>
          Engenheiro de Software Sênior ·{' '}
          <mark style={{ background: 'rgba(10,102,194,0.12)', color: '#0a66c2', borderRadius: 3, padding: '0 3px', fontWeight: 600 }}>TypeScript</mark>
          {' '}·{' '}
          <mark style={{ background: 'rgba(10,102,194,0.12)', color: '#0a66c2', borderRadius: 3, padding: '0 3px', fontWeight: 600 }}>React</mark>
          {' '}· APIs escaláveis
        </p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {[
          { label: 'Aparições em buscas de recrutadores', before: 12, after: 41, max: 50 },
          { label: 'Keywords técnicas no perfil',         before: 3,  after: 11, max: 15 },
        ].map(d => (
          <div key={d.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
              <span style={{ fontSize: '0.63rem', color: '#62568f' }}>{d.label}</span>
              <span style={{ fontSize: '0.63rem', color: '#0a66c2', fontWeight: 700 }}>{d.before} → {d.after}</span>
            </div>
            <div style={{ height: 4, borderRadius: 9999, background: 'rgba(10,102,194,0.10)' }}>
              <div style={{ width: `${(d.after / d.max) * 100}%`, height: '100%', background: '#0a66c2', borderRadius: 9999 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Feature data ───────────────────────────────────────────────── */
type Feature = {
  id: string;
  category: string;
  description: string;
  accent: string;
  glow: string;
  Visual: React.ComponentType;
};

const FEATURES: Feature[] = [
  { id: 'score',    category: 'Score ATS',            description: 'Cada score tem um motivo. Veja exatamente onde seu currículo perde pontos — por dimensão, com peso e contexto.',                  accent: '#6b4fff', glow: 'rgba(107,79,255,0.22)',  Visual: ScoreVisual    },
  { id: 'keywords', category: 'Gap de Keywords',       description: 'Mostramos quais termos da vaga ainda não aparecem no seu currículo, palavra por palavra. Presentes, parciais e ausentes.',         accent: '#2d8a78', glow: 'rgba(45,138,120,0.45)',  Visual: KeywordsVisual },
  { id: 'rewrite',  category: 'Reescrita com IA',      description: 'A IA reescreve trechos do seu CV usando as keywords da vaga — sem adicionar cargos, projetos ou habilidades que você não tem.',   accent: '#7b35b0', glow: 'rgba(123,53,176,0.22)',  Visual: RewriteVisual  },
  { id: 'history',  category: 'Histórico de análises', description: 'Cada análise fica salva. Acompanhe se seus scores estão subindo, quais vagas encaixam melhor e o que mudou entre versões.',        accent: '#4c7edb', glow: 'rgba(76,126,219,0.45)',  Visual: HistoryVisual  },
  { id: 'builder',  category: 'CV Builder',            description: 'Para cada vaga analisada, o CV Builder gera uma variante do seu currículo com as keywords inseridas no seu próprio texto — diferente por processo seletivo, pronta para baixar.',    accent: '#2fae66', glow: 'rgba(47,174,102,0.32)',  Visual: BuilderVisual  },
  { id: 'match',    category: 'Match com a vaga',      description: 'O score de compatibilidade cruza seu perfil com os requisitos — senioridade, stack, idioma — e mostra onde a divergência vai custar pontos.', accent: '#d9921a', glow: 'rgba(217,146,26,0.22)',  Visual: MatchVisual    },
  { id: 'linkedin', category: 'LinkedIn · Perfil',     description: 'Importe seu perfil LinkedIn e receba sugestões de headline, resumo e competências com as keywords que recrutadores usam nas buscas — sem mudar quem você é profissionalmente.', accent: '#0a66c2', glow: 'rgba(10,102,194,0.22)', Visual: LinkedInVisual },
];

const N = FEATURES.length;
const AUTOPLAY_MS = 6000;
const FEATURE_COPY: Record<string, string> = {
  score: 'Entenda por categoria onde o currículo perde força: skills, experiência, formação, must-haves e leitura ATS.',
  keywords: 'Veja termos presentes, parciais e ausentes na comparação entre currículo e descrição da vaga.',
  rewrite: 'Compare trechos originais e reescritos com linguagem da vaga, sem inventar cargos, projetos ou habilidades.',
  history: 'Acompanhe análises anteriores, score por vaga e evolução das versões que você já gerou.',
  builder: 'Gere uma variante do currículo para a vaga, revise no editor, compare impacto e baixe em PDF.',
  match: 'Cruze senioridade, stack, idioma e requisitos obrigatórios para saber se vale ajustar antes de aplicar.',
  linkedin: 'Receba sugestões para headline, resumo e competências usando termos que recrutadores buscam.',
};
const DELIVERABLES = [
  'Score ATS explicado',
  'Keywords por status',
  'CV Builder por vaga',
  'Antes/depois editável',
  'Histórico de análises',
  'Sugestões para LinkedIn',
];

/* ─── Carousel ───────────────────────────────────────────────────── */
export function FeatureCarousel() {
  const [activeIdx, setActiveIdx] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pointerRef  = useRef({ x0: 0, live: false });
  const cardRef     = useRef<HTMLDivElement | null>(null);

  const feature = FEATURES[activeIdx];

  /* Auto-advance — resets whenever called, so manual nav restarts the clock */
  const startAutoplay = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setActiveIdx(i => wrapN(i + 1, N));
    }, AUTOPLAY_MS);
  }, []);

  useEffect(() => {
    startAutoplay();
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [startAutoplay]);

  /* Manual dot navigation */
  const goTo = useCallback((next: number) => {
    setActiveIdx(next);
    startAutoplay(); // reset timer on manual interaction
  }, [startAutoplay]);

  /* Touch / pointer swipe */
  const onPointerDown = (e: React.PointerEvent) => {
    pointerRef.current = { x0: e.clientX, live: true };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!pointerRef.current.live) return;
    const dx = e.clientX - pointerRef.current.x0;
    pointerRef.current.live = false;
    if (Math.abs(dx) > 50) {
      setActiveIdx(i => wrapN(i + (dx < 0 ? 1 : -1), N));
      startAutoplay();
    }
  };
  const onPointerCancel = () => { pointerRef.current.live = false; };

  /* Tilt on active card — direct DOM mutation, zero re-renders */
  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left)  / rect.width  - 0.5) * 10;
    const y = -((e.clientY - rect.top)  / rect.height - 0.5) * 8;
    el.style.transform = `perspective(700px) rotateX(${y}deg) rotateY(${x}deg)`;
  };
  const onMouseLeave = () => {
    if (cardRef.current)
      cardRef.current.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg)';
  };

  return (
    <section
      id="features"
      className="relative overflow-hidden py-20 md:py-28"
      style={{ background: 'var(--color-bg)' }}
    >
      {/* Grid lines — visíveis no centro, dissolvem nas bordas */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(107,79,255,0.14) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(107,79,255,0.14) 1px, transparent 1px)
          `,
          backgroundSize: '32px 32px',
          WebkitMaskImage: 'radial-gradient(ellipse 65% 65% at 50% 50%, #000 30%, transparent 72%)',
          maskImage:       'radial-gradient(ellipse 65% 65% at 50% 50%, #000 30%, transparent 72%)',
        }}
      />

      {/* Glow cromático — reage ao feature ativo */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse 70% 55% at 50% 60%, ${feature.glow}, transparent 68%)`,
          transition: 'background 0.9s ease',
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4">

        {/* Static section header */}
        <div className="text-center mb-12 md:mb-16">
          <span
            className="text-xs font-bold uppercase tracking-widest mb-3 block"
            style={{ color: 'var(--color-accent)' }}
          >
            O que você recebe
          </span>
          <h2
            className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold mb-4 leading-tight"
            style={{ fontFamily: 'var(--font-family-display)', color: 'var(--color-dark)', letterSpacing: '-0.025em' }}
          >
            Diagnóstico sem achismo
          </h2>
          <p
            style={{ color: 'var(--color-muted)', fontSize: '1rem', maxWidth: '40rem', margin: '0 auto', lineHeight: 1.65 }}
          >
            Para cada vaga, o CV Striker mostra o que o filtro automático provavelmente está lendo: score, keywords, requisitos obrigatórios, versão editável do currículo e histórico para comparar evolução.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2.5">
            {DELIVERABLES.map(item => (
              <span
                key={item}
                className="rounded-full border px-3 py-1.5 text-xs font-bold"
                style={{ borderColor: 'rgba(107,79,255,0.18)', background: 'rgba(255,255,255,0.72)', color: 'var(--color-dark)' }}
              >
                {item}
              </span>
            ))}
          </div>
          <p
            key={activeIdx}
            style={{ color: feature.accent, fontSize: '0.9rem', fontWeight: 700, maxWidth: '34rem', margin: '1.25rem auto 0', lineHeight: 1.55, animation: 'var(--animate-fade-up)' }}
          >
            {FEATURE_COPY[feature.id] ?? feature.description}
          </p>
        </div>

        {/* Stage */}
        <div
          className="relative select-none"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerCancel}
          onPointerCancel={onPointerCancel}
          style={{ touchAction: 'pan-y' }}
        >
          {/* Perspective grid — all slides stack at center, transforms spread them */}
          <div
            style={{
              display: 'grid',
              placeItems: 'center',
              height: 'clamp(340px, 46vw, 410px)',
              width: '100%',
              perspective: '1200px',
              perspectiveOrigin: '50% 50%',
            }}
          >
            {FEATURES.map((feat, idx) => {
              const offset   = getOffset(idx, activeIdx, N);
              const isActive = offset === 0;
              const isPrev   = offset === -1;
              const isNext   = offset === 1;

              return (
                <div
                  key={feat.id}
                  style={{ ...getSlideStyle(offset), width: 282 }}
                  onClick={() => {
                    if (isPrev) { goTo(wrapN(activeIdx - 1, N)); }
                    if (isNext) { goTo(wrapN(activeIdx + 1, N)); }
                  }}
                  aria-hidden={!isActive}
                >
                  <div
                    ref={isActive ? cardRef : null}
                    onMouseMove={isActive ? onMouseMove : undefined}
                    onMouseLeave={isActive ? onMouseLeave : undefined}
                    style={{
                      width: '100%',
                      minHeight: 'clamp(300px, 40vw, 360px)',
                      borderRadius: 20,
                      padding: '18px 20px',
                      background: '#ffffff',
                      cursor: (isPrev || isNext) ? 'pointer' : 'default',
                      transition: 'transform 0.12s ease, box-shadow 0.4s ease',
                      border: `2px solid ${isActive ? feat.accent + '50' : 'rgba(107,79,255,0.12)'}`,
                      boxShadow: isActive
                        ? `0 24px 64px ${feat.glow}, 0 6px 20px rgba(0,0,0,0.10), 0 0 0 4px ${feat.accent}28`
                        : '0 4px 18px rgba(107,79,255,0.08)',
                    }}
                  >
                    {/* Category badge */}
                    <div style={{ marginBottom: 13 }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '3px 9px',
                        borderRadius: 9999,
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        letterSpacing: '0.03em',
                        background: `${feat.accent}18`,
                        color: feat.accent,
                      }}>
                        {feat.category}
                      </span>
                    </div>

                    <feat.Visual />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dot navigation — only control, centered below the stage */}
          <div className="flex items-center justify-center gap-2 mt-10" role="tablist" aria-label="Selecionar feature">
            {FEATURES.map((feat, i) => (
              <button
                key={i}
                role="tab"
                aria-selected={i === activeIdx}
                aria-label={feat.category}
                onClick={() => goTo(i)}
                style={{
                  height: 6,
                  width: i === activeIdx ? 22 : 6,
                  borderRadius: 9999,
                  background: i === activeIdx ? feature.accent : 'rgba(107,79,255,0.30)',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0,
                  transition: 'width 0.35s cubic-bezier(0.16, 1, 0.3, 1), background 0.4s ease',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
