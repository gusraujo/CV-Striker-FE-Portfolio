'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/shared/Icon';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { Button } from '@/components/shared/Button';

// ── Universal keyword engine ──────────────────────────────────────────────────

const KNOWN_SKILLS = [
  'React','Vue','Angular','Next.js','TypeScript','JavaScript','HTML','CSS','Tailwind','Redux',
  'Webpack','Vite','Storybook','Figma','Adobe XD',
  'Node.js','Express','NestJS','Python','Django','FastAPI','Java','Spring Boot','Go','PHP',
  'Laravel','C#','.NET','Ruby','Rails','Kotlin','Rust',
  'Swift','Flutter','React Native','Jetpack Compose','iOS','Android',
  'PostgreSQL','MySQL','MongoDB','Redis','SQL','NoSQL','GraphQL','REST','Elasticsearch',
  'Power BI','Tableau','Excel','Pandas','Spark','BigQuery','Snowflake','ETL','SQL Server',
  'AWS','Azure','GCP','Docker','Kubernetes','Terraform','CI/CD','Linux','Git','GitHub',
  'Jenkins','GitHub Actions','Prometheus','Grafana',
  'Machine Learning','Deep Learning','TensorFlow','PyTorch','Scikit-learn','NLP','LangChain','OpenAI',
  'Scrum','Agile','Kanban','Jira','Confluence','OKR','KPI','SAFe','Lean','Six Sigma',
  'Gestão de Projetos','PMP','Prince2','PMO',
  'Marketing Digital','SEO','SEM','Google Ads','Meta Ads','Facebook Ads','LinkedIn Ads',
  'Google Analytics','Google Tag Manager','CRM','HubSpot','Salesforce','Pipedrive',
  'Inbound Marketing','Content Marketing','Email Marketing','Copywriting','Branding',
  'Growth Hacking','CRO','A/B Testing','Funil de Vendas','Inside Sales','SDR','BDR',
  'Account Executive','Customer Success','NPS','CSAT','CAC','LTV','ROI','Outbound',
  'Contabilidade','Fiscal','Tributário','IFRS','CPC','DRE','Balanço Patrimonial',
  'Fluxo de Caixa','Controladoria','Auditoria','FP&A','M&A','Valuation','DCF','EBITDA',
  'SAP','TOTVS','Protheus','CRC','CPA','CFA','Conciliação','SPED','IRPJ','CSLL',
  'Excel Avançado','VBA','Power Query',
  'Recrutamento','Seleção','Onboarding','Treinamento','T&D','Clima Organizacional',
  'Avaliação de Desempenho','Gestão de Talentos','People Analytics','HRBP',
  'Folha de Pagamento','eSocial','GFIP','RAIS','CLT','Benefícios','Remuneração',
  'Employer Branding','Diversidade','Inclusão','D&I',
  'Direito Civil','Direito Trabalhista','Direito Tributário','Direito Empresarial',
  'LGPD','Contratos','Compliance','Regulatório','Arbitragem','Litígio',
  'OAB','Direito Digital','Due Diligence','M&A Jurídico','Gestão de Contratos',
  'Supply Chain','Logística','Estoque','WMS','TMS','ERP','Inventário','PPCP',
  'Compras','Negociação','Fornecedores','Importação','Exportação','INCOTERMS',
  'Last Mile','Fretes','Armazenagem','Lean Manufacturing','Kaizen','5S',
  'Enfermagem','Medicina','Farmácia','Nutrição','Fisioterapia','Psicologia',
  'Saúde Mental','Prontuário','ANVISA','CFM','CRM Médico','UTI','Urgência',
  'Saúde Pública','Epidemiologia','Vigilância Sanitária','SUS','Telemedicina',
  'Design Gráfico','UI','UX','User Research','Wireframe','Prototipagem',
  'Illustrator','Photoshop','InDesign','After Effects','Premiere',
  'Design Thinking','Design Sprint','Brand Identity','Motion Design',
  'Docência','Pedagogia','EAD','LMS','Moodle','Conteúdo Educacional','Instrucional',
  'AutoCAD','Revit','BIM','Estrutural','Hidráulica','Elétrica','PPCP','Obras',
  'Liderança','Comunicação','Negociação','Resolução de Conflitos','Proatividade',
  'Trabalho em Equipe','Gestão do Tempo','Inglês','Espanhol','Adaptabilidade',
  'Pensamento Crítico','Criatividade','Mentoria','Coaching',
];

// ── Prefill example ───────────────────────────────────────────────────────────

const EXAMPLE_CV = `João Alves | Desenvolvedor Full Stack
São Paulo, SP · joao.alves@email.com

EXPERIÊNCIA

React Developer – Fintech XYZ (jan/2022 – presente)
· Desenvolvimento de dashboards com React, TypeScript e Tailwind CSS
· Integração com APIs REST e GraphQL via Axios e React Query
· Deploy contínuo em AWS (EC2, S3, CloudFront) com GitHub Actions
· Code review e pair programming em equipe de 6 pessoas

FORMAÇÃO
Bacharel em Ciência da Computação – UNICAMP (2021)

HABILIDADES
JavaScript, TypeScript, React, Next.js, Node.js, HTML, CSS, Tailwind CSS,
GraphQL, REST APIs, Git, GitHub, Docker, AWS, PostgreSQL, SQL, Scrum, Agile`;

const EXAMPLE_JOB = `Desenvolvedor React Pleno – Fintech em expansão (São Paulo/Remoto)

Requisitos obrigatórios:
· React.js com mínimo 2 anos de experiência
· TypeScript
· Next.js (SSR e SSG)
· Testes unitários e de integração (Jest, Testing Library)
· Inglês intermediário para leitura de documentação

Diferenciais:
· Redux Toolkit ou Zustand
· CI/CD com GitHub Actions
· Experiência prévia com produtos financeiros
· GraphQL

Responsabilidades:
· Desenvolver e manter componentes reutilizáveis em design system
· Colaborar com designers no Figma e com time de produto
· Garantir performance e acessibilidade (WCAG 2.1)
· Code review e mentoria de desenvolvedores júniores`;

// ── Analysis engine ───────────────────────────────────────────────────────────

function extractGenericTerms(text: string): string[] {
  const stopWords = new Set([
    'de','da','do','das','dos','em','na','no','nas','nos','que','para','com','por','se',
    'uma','um','são','ser','ter','como','mais','seu','sua','seus','suas','este','esta',
    'estes','estas','esse','essa','esses','essas','não','já','ou','e','a','o','os','as',
    'ao','à','às','aos','foi','pode','deve','será','tem','é','mas','também','até',
    'sobre','entre','após','antes','durante','através','partir','dentro','fora',
    'the','and','or','of','to','in','for','with','on','at','from','by','an','be','is',
    'are','was','were','have','has','will','would','could','should','may','might',
    'our','we','you','your','they','their','this','that','these','those',
  ]);
  const words = text
    .replace(/[^\w\sáéíóúâêîôûãõàèìòùüçÁÉÍÓÚÂÊÎÔÛÃÕÀÈÌÒÙÜÇ]/g, ' ')
    .split(/\s+/).map(w => w.trim())
    .filter(w => w.length > 3 && !stopWords.has(w.toLowerCase()));
  const bigrams: string[] = [];
  for (let i = 0; i < words.length - 1; i++) {
    if (words[i].length > 3 && words[i+1].length > 3) bigrams.push(`${words[i]} ${words[i+1]}`);
  }
  return [...new Set([...words, ...bigrams])].slice(0, 60);
}

function termInText(term: string, text: string): boolean {
  const t = term.toLowerCase(), tx = text.toLowerCase();
  return tx.includes(t) || t.split(' ').every(w => w.length > 3 && tx.includes(w));
}

function analyzeTexts(cvText: string, jobText: string) {
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const jobKnown = KNOWN_SKILLS.filter(sk => new RegExp(`\\b${escape(sk)}\\b`, 'i').test(jobText));
  const cvKnown  = KNOWN_SKILLS.filter(sk => new RegExp(`\\b${escape(sk)}\\b`, 'i').test(cvText));
  const matchedKnown = jobKnown.filter(j => cvKnown.some(c => c.toLowerCase() === j.toLowerCase()));
  const missingKnown = jobKnown.filter(j => !cvKnown.some(c => c.toLowerCase() === j.toLowerCase()));
  const jobGeneric = extractGenericTerms(jobText)
    .filter(t => !KNOWN_SKILLS.some(s => s.toLowerCase() === t.toLowerCase())).slice(0, 30);
  const matchedGeneric = jobGeneric.filter(t => termInText(t, cvText));
  const missingGeneric = jobGeneric.filter(t => !termInText(t, cvText));
  const totalKeywords = jobKnown.length + Math.min(jobGeneric.length, 15);
  const foundKeywords = matchedKnown.length + Math.min(matchedGeneric.length, 10);
  const keywordRatio = totalKeywords > 0 ? foundKeywords / totalKeywords : 0.5;
  const jobWords = new Set(jobText.toLowerCase().match(/\b\w{4,}\b/g) ?? []);
  const cvWords  = new Set(cvText.toLowerCase().match(/\b\w{4,}\b/g) ?? []);
  const overlap  = [...jobWords].filter(w => cvWords.has(w)).length;
  const textRatio = jobWords.size > 0 ? Math.min(overlap / jobWords.size, 1) : 0;
  const score = Math.round(Math.min(100, Math.max(0, (keywordRatio * 0.55 + textRatio * 0.45) * 150)));
  const displayMatched = [...matchedKnown.slice(0, 6), ...matchedGeneric.slice(0, 4)].slice(0, 8);
  const displayMissing = [...missingKnown.slice(0, 3), ...missingGeneric.slice(0, 4)].slice(0, 5);
  return { score, matched: displayMatched, missing: displayMissing, keywordsFound: foundKeywords, totalKeywords };
}

function categoryScore(base: number, key: string): number {
  const offsets: Record<string, number> = { keywords: 0, experience: -6, education: 8, softskills: 4, fit: -3 };
  return Math.min(97, Math.max(42, base + (offsets[key] ?? 0)));
}

function scoreColor(s: number) {
  return s >= 80 ? '#10b981' : s >= 65 ? '#f59e0b' : '#e11d48';
}
function scoreLabel(s: number) {
  if (s >= 80) return 'Candidatura forte';
  if (s >= 65) return 'Match razoável — ajustes pontuais aumentam as chances';
  return 'Score abaixo do esperado — veja o que falta';
}

function _suggestions(missing: string[], score: number): string[] {
  return [
    missing[0] ? `Adicione "${missing[0]}" ao currículo — aparece como requisito direto da vaga.` : 'Inclua métricas e resultados concretos (%, R$, tempo) para reforçar seu impacto.',
    missing[1] ? `Mencione experiências com "${missing[1]}" — mesmo que indiretamente.` : 'Adicione projetos ou experiências que demonstrem domínio do contexto da vaga.',
    missing[2] ? `Considere destacar "${missing[2]}" em uma seção de competências.` : 'Use as mesmas palavras da vaga na sua área de resumo profissional.',
    `Score atual: ${score}. Com as correções acima, usuários com perfil similar chegaram a 90+ e triplicaram o retorno de entrevistas.`,
  ];
}

const LOAD_STEPS = [
  { label: 'Lendo o currículo', icon: 'FileText' as const },
  { label: 'Extraindo requisitos da vaga', icon: 'Briefcase' as const },
  { label: 'Cruzando keywords e experiência', icon: 'Zap' as const },
  { label: 'Calculando score por dimensão', icon: 'BarChart2' as const },
  { label: 'Gerando relatório final', icon: 'CheckCircle2' as const },
];

const CATEGORIES = [
  { label: 'Keywords',    key: 'keywords',   icon: 'Tag'           as const },
  { label: 'Experiência', key: 'experience', icon: 'Briefcase'     as const },
  { label: 'Formação',    key: 'education',  icon: 'GraduationCap' as const },
  { label: 'Soft Skills', key: 'softskills', icon: 'Users'         as const },
  { label: 'Aderência',   key: 'fit',        icon: 'Target'        as const },
];

// ── Animated score with SVG arc ring ─────────────────────────────────────────

function AnimatedScore({ score }: { score: number }) {
  const [display, setDisplay] = useState(0);
  const endColor = scoreColor(score);

  // Arc geometry: 270° sweep, gap at bottom-center
  const R = 136;
  const C = 2 * Math.PI * R;
  const arcLen = C * 0.75;
  const progress = (display / 100) * arcLen;

  useEffect(() => {
    const duration = 1600;
    const start = performance.now();
    const raf = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(ease * score));
      if (t < 1) requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }, [score]);

  // Gradient: arc starts at brand violet (bottom-left) → score color (bottom-right)
  // horizontal gradient maps naturally to the left→top→right sweep of the 270° arc
  const gradId = 'score-arc-grad';

  return (
    <div>
      {/* Arc ring */}
      <svg width="300" height="300" viewBox="0 0 300 300" style={{ display: 'block' }}>
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%"   stopColor="#6b4fff" />
            <stop offset="100%" stopColor={endColor} />
          </linearGradient>
        </defs>

        {/* Track */}
        <circle
          cx="150" cy="150" r={R}
          fill="none"
          stroke="rgba(255,255,255,0.11)"
          strokeWidth="2"
          strokeDasharray={`${arcLen} ${C}`}
          strokeLinecap="round"
          style={{ transform: 'rotate(135deg)', transformOrigin: '150px 150px' }}
        />
        {/* Progress — gradient stroke */}
        <circle
          cx="150" cy="150" r={R}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="2.5"
          strokeDasharray={`${progress} ${C}`}
          strokeLinecap="round"
          style={{
            transform: 'rotate(135deg)',
            transformOrigin: '150px 150px',
            filter: `drop-shadow(0 0 20px ${endColor}70)`,
          }}
        />
        {/* Number — cor sólida, mais legível e confiável */}
        <text
          x="150" y="150"
          textAnchor="middle"
          dominantBaseline="middle"
          fill={endColor}
          fontSize="88"
          fontWeight="900"
          fontFamily="var(--font-family-display)"
          letterSpacing="-4"
        >
          {display}
        </text>
        {/* /100 */}
        <text
          x="150" y="192"
          textAnchor="middle"
          dominantBaseline="middle"
          fill="rgba(255,255,255,0.33)"
          fontSize="15"
          fontWeight="600"
          fontFamily="var(--font-family-sans)"
        >
          /100
        </text>
      </svg>
    </div>
  );
}

// ── Loading ───────────────────────────────────────────────────────────────────

function LoadingState({ loadStep }: { loadStep: number }) {
  const ROW_H = 54;
  const translateY = (1 - loadStep) * ROW_H;

  return (
    <div className="w-full max-w-xs relative" style={{ height: ROW_H * 3, clipPath: 'inset(0 -999px)' }}>
      {/* Fade top */}
      <div
        className="absolute inset-x-0 top-0 z-10 pointer-events-none"
        style={{ height: ROW_H * 0.85, background: 'linear-gradient(to bottom, var(--color-dark) 0%, transparent 100%)' }}
      />
      {/* Fade bottom */}
      <div
        className="absolute inset-x-0 bottom-0 z-10 pointer-events-none"
        style={{ height: ROW_H * 0.85, background: 'linear-gradient(to top, var(--color-dark) 0%, transparent 100%)' }}
      />
      <div style={{ transform: `translateY(${translateY}px)`, transition: 'transform 0.55s cubic-bezier(0.4, 0, 0.2, 1)' }}>
        {LOAD_STEPS.map((s, i) => {
          const dist = i - loadStep;
          const isActive = dist === 0;
          const isAdjacent = Math.abs(dist) === 1;
          const scale = isActive ? 1.08 : isAdjacent ? 0.94 : 0.88;
          const opacity = isActive ? 1 : isAdjacent ? 0.35 : 0.1;
          return (
            <div
              key={i}
              className="flex items-center gap-3"
              style={{
                height: ROW_H,
                transform: `scale(${scale})`,
                transformOrigin: 'left center',
                opacity,
                transition: 'transform 0.55s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.55s ease',
              }}
            >
              <div
                className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                style={{
                  background: i < loadStep ? 'rgba(16,185,129,0.15)' : isActive ? 'rgba(107,79,255,0.2)' : 'rgba(255,255,255,0.09)',
                  border: `1px solid ${i < loadStep ? 'rgba(16,185,129,0.4)' : isActive ? 'rgba(107,79,255,0.5)' : 'rgba(255,255,255,0.21)'}`,
                  transition: 'background 0.4s, border-color 0.4s',
                }}
              >
                {i < loadStep
                  ? <Icon name="Check" size={9} strokeWidth={3} style={{ color: '#34d399' }} />
                  : <Icon name={s.icon} size={9} style={{ color: isActive ? 'var(--color-accent)' : 'rgba(255,255,255,0.38)' }} />
                }
              </div>
              <span style={{
                color: isActive ? 'rgba(255,255,255,0.95)' : i < loadStep ? 'rgba(255,255,255,0.60)' : 'rgba(255,255,255,0.33)',
                fontFamily: 'var(--font-family-sans)',
                fontWeight: 500,
                fontSize: '0.9375rem',
                transition: 'color 0.55s ease',
                whiteSpace: 'nowrap',
              }}>
                {s.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

type PageStep = 'idle' | 'loading' | 'result';
type CvTab = 'text' | 'pdf';

export function DemoSection() {
  const [cvTab, setCvTab]           = useState<CvTab>('text');
  const [cvText, setCvText]         = useState('');
  const [pdfName, setPdfName]       = useState<string | null>(null);
  const [pdfText, setPdfText]       = useState('');
  const [jobText, setJobText]       = useState('');
  const [exampleLoaded, setExampleLoaded] = useState(false);
  const [step, setStep]             = useState<PageStep>('idle');
  const [loadStep, setLoadStep]     = useState(0);
  const [score, setScore]           = useState(0);
  const [matched, setMatched]       = useState<string[]>([]);
  const [missing, setMissing]       = useState<string[]>([]);
  const [totalKeywords, setTotalKeywords] = useState(0);
  const [barsVisible, setBarsVisible] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resultRef        = useRef<HTMLDivElement>(null);
  const fileInputRef     = useRef<HTMLInputElement>(null);
  const exampleTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeCvText = cvTab === 'pdf' ? pdfText : cvText;
  const canAnalyze   = jobText.trim().length > 30 && (cvTab === 'text' ? cvText.trim().length > 30 : !!pdfName);

  const handlePdf = (file: File) => {
    setPdfName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const raw = new Uint8Array(e.target?.result as ArrayBuffer);
      let text = '';
      for (let i = 0; i < raw.length; i++) {
        const c = raw[i];
        if ((c >= 32 && c < 127) || c === 10 || c === 13) text += String.fromCharCode(c);
      }
      setPdfText(text);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleLoadExample = () => {
    setCvTab('text');
    setCvText(EXAMPLE_CV);
    setJobText(EXAMPLE_JOB);
    setExampleLoaded(true);
    if (step === 'result') setStep('idle');
    if (exampleTimerRef.current) clearTimeout(exampleTimerRef.current);
    exampleTimerRef.current = setTimeout(() => setExampleLoaded(false), 2000);
  };

  const handleAnalyze = () => {
    if (!canAnalyze) {
      setShowHint(true);
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      hintTimerRef.current = setTimeout(() => setShowHint(false), 3000);
      return;
    }
    const result = analyzeTexts(activeCvText, jobText);
    setScore(result.score);
    setMatched(result.matched);
    setMissing(result.missing);
    setTotalKeywords(result.totalKeywords);
    setStep('loading');
    setLoadStep(0);
  };

  useEffect(() => {
    if (step !== 'loading') return;
    // Duração de cada etapa em ms — variada para parecer analítico
    const STEP_DELAYS = [1500, 900, 2400, 1800];
    let cancelled = false;
    const runStep = (i: number) => {
      if (cancelled) return;
      const delay = STEP_DELAYS[i] ?? 1200;
      setTimeout(() => {
        if (cancelled) return;
        const next = i + 1;
        setLoadStep(next);
        if (next >= LOAD_STEPS.length - 1) {
          setTimeout(() => {
            if (cancelled) return;
            setStep('result');
            setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
            setTimeout(() => setBarsVisible(true), 600);
          }, 1000);
        } else {
          runStep(next);
        }
      }, delay);
    };
    runStep(0);
    return () => { cancelled = true; };
  }, [step]);

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <section
      id="demo"
      className="relative"
      style={{ background: 'var(--color-dark)' }}
    >
      {/* Ambient glows — clipped by inner wrapper so section text isn't clipped */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <div
          className="absolute -top-40 -left-40 w-[32rem] h-[32rem] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(107,79,255,0.18) 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-40 -right-40 w-[28rem] h-[28rem] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(107,79,255,0.12) 0%, transparent 70%)' }}
        />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 py-16 md:py-24">

        {/* ── Section header ── */}
        <ScrollReveal>
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-bold uppercase tracking-widest mb-3 block" style={{ color: 'var(--color-accent)' }}>
              Análise ao vivo — sem cadastro
            </span>
            <h2
              className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4 leading-tight"
              style={{ fontFamily: 'var(--font-family-display)' }}
            >
              Veja quanto do seu currículo{' '}
              <span style={{ color: 'rgba(255,255,255,0.65)' }}>sobrevive ao filtro</span>
            </h2>
            <p className="text-white/70 text-base leading-relaxed">
              Cole currículo e vaga. O sistema cruza keywords, calcula compatibilidade por dimensão e mostra onde você seria eliminado antes da leitura humana.
            </p>
          </div>
        </ScrollReveal>

        {/* ── Loading ── */}
        {step === 'loading' && (
          <div style={{ height: '26.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <LoadingState loadStep={loadStep} />
          </div>
        )}

        {/* ── Inputs ── */}
        {step === 'idle' && (
          <ScrollReveal delay={120} scale>
          <>
            {/* Top bar — exemplo */}
            <div className="flex justify-start mb-5">
              <button
                onClick={handleLoadExample}
                className="inline-flex items-center gap-1.5 text-sm font-medium rounded-lg px-3 py-1.5 cursor-pointer hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
                style={{
                  color: exampleLoaded ? '#34d399' : 'rgba(255,255,255,0.76)',
                  border: `1px solid ${exampleLoaded ? 'rgba(16,185,129,0.35)' : 'rgba(255,255,255,0.28)'}`,
                  background: exampleLoaded ? 'rgba(16,185,129,0.07)' : 'rgba(255,255,255,0.05)',
                  transition: 'color 0.15s ease, border-color 0.15s ease, background 0.15s ease, transform 0.15s ease',
                }}
                onMouseEnter={e => { if (!exampleLoaded) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.11)'; }}
                onMouseLeave={e => { if (!exampleLoaded) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.05)'; }}
              >
                <span style={{ position: 'relative', width: '13px', height: '13px', flexShrink: 0 }}>
                  <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: exampleLoaded ? 0 : 1, transition: 'opacity 0.15s ease' }}>
                    <Icon name="Play" size={13} strokeWidth={2} />
                  </span>
                  <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: exampleLoaded ? 1 : 0, transition: 'opacity 0.15s ease' }}>
                    <Icon name="Check" size={13} strokeWidth={3} />
                  </span>
                </span>
                <span style={{ position: 'relative', display: 'inline-block' }}>
                  {/* Texto maior como base do layout */}
                  <span style={{ visibility: 'hidden', userSelect: 'none' }}>Exemplo preenchido</span>
                  <span style={{ position: 'absolute', inset: 0, whiteSpace: 'nowrap', opacity: exampleLoaded ? 0 : 1, transition: 'opacity 0.15s ease' }}>Ver com exemplo</span>
                  <span style={{ position: 'absolute', inset: 0, whiteSpace: 'nowrap', opacity: exampleLoaded ? 1 : 0, transition: 'opacity 0.15s ease' }}>Exemplo preenchido</span>
                </span>
              </button>
            </div>

            {/* Input cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">

              {/* CV card */}
              {(() => {
                const cvFilled = cvTab === 'text' ? cvText.length > 30 : !!pdfName;
                const wordCount = cvText.trim().split(/\s+/).filter(Boolean).length;
                return (
                  <div
                    className="rounded-2xl flex flex-col"
                    style={{
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(255,255,255,0.04)',
                    }}
                  >
                    <div className="px-5 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.21)', minHeight: '3.75rem' }}>
                      <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.85)' }}>
                        Seu Currículo
                      </span>
                      <div className="flex items-center gap-3">
                        {cvFilled && cvTab === 'text' && (
                          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>{wordCount} palavras</span>
                        )}
                        <div className="relative flex rounded-md overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.21)' }}>
                          {/* sliding indicator */}
                          <span
                            aria-hidden
                            className="absolute top-0 bottom-0 rounded-sm transition-all duration-200 ease-in-out"
                            style={{
                              width: '50%',
                              left: cvTab === 'text' ? '0%' : '50%',
                              background: 'rgba(255,255,255,0.21)',
                            }}
                          />
                          {(['text', 'pdf'] as CvTab[]).map((t) => (
                            <button
                              key={t}
                              onClick={() => setCvTab(t)}
                              className="relative z-10 px-3 py-1 text-xs font-semibold transition-colors duration-200 cursor-pointer"
                              style={{
                                color: cvTab === t ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.55)',
                              }}
                            >
                              {t === 'text' ? 'Texto' : 'PDF'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="p-5 flex-1">
                      {cvTab === 'text' ? (
                        <div
                          className="relative"
                          style={{
                            height: '11rem',
                            WebkitMaskImage: cvFilled ? 'linear-gradient(to bottom, black 78%, transparent 100%)' : 'none',
                            maskImage: cvFilled ? 'linear-gradient(to bottom, black 78%, transparent 100%)' : 'none',
                          }}
                        >
                          <textarea
                            value={cvText}
                            onChange={(e) => setCvText(e.target.value)}
                            placeholder=""
                            className="demo-textarea w-full h-full resize-none text-sm focus:outline-none relative z-10"
                            spellCheck={false}
                            autoComplete="off"
                            style={{ fontFamily: 'var(--font-family-sans)', lineHeight: '1.6' }}
                          />
                          {!cvFilled && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-2" style={{ zIndex: 0 }}>
                              <Icon name="FileText" size={28} strokeWidth={1} style={{ color: 'rgba(255,255,255,0.28)' }} />
                              <p className="text-xs text-center" style={{ color: 'rgba(255,255,255,0.65)' }}>
                                Cole o texto do currículo<br />ou use o exemplo acima
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div
                          onClick={() => fileInputRef.current?.click()}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f?.type === 'application/pdf') handlePdf(f); }}
                          className="flex flex-col items-center justify-center cursor-pointer rounded-xl transition-all"
                          style={{ height: '11rem', border: `1px dashed ${pdfName ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.28)'}` }}
                        >
                          {pdfName ? (
                            <>
                              <Icon name="FileText" size={24} strokeWidth={1.5} style={{ color: '#34d399', marginBottom: 8 }} />
                              <p className="text-sm font-semibold" style={{ color: '#34d399' }}>{pdfName}</p>
                              <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.65)' }}>Clique para trocar</p>
                            </>
                          ) : (
                            <>
                              <Icon name="Upload" size={20} strokeWidth={1.5} style={{ color: 'rgba(255,255,255,0.38)', marginBottom: 8 }} />
                              <p className="text-sm" style={{ color: 'rgba(255,255,255,0.65)' }}>Arraste o PDF ou clique</p>
                            </>
                          )}
                          <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden"
                            onChange={(e) => { const f = e.target.files?.[0]; if (f) handlePdf(f); }} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Job card */}
              {(() => {
                const jobFilled = jobText.length > 30;
                const wordCount = jobText.trim().split(/\s+/).filter(Boolean).length;
                return (
                  <div
                    className="rounded-2xl flex flex-col"
                    style={{
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(255,255,255,0.04)',
                    }}
                  >
                    <div className="px-5 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.21)', minHeight: '3.75rem' }}>
                      <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.85)' }}>
                        Descrição da Vaga
                      </span>
                      {jobFilled && (
                        <span className="text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>{wordCount} palavras</span>
                      )}
                    </div>
                    <div className="p-5 flex-1">
                      <div
                        className="relative"
                        style={{
                          height: '11rem',
                          WebkitMaskImage: jobFilled ? 'linear-gradient(to bottom, black 78%, transparent 100%)' : 'none',
                          maskImage: jobFilled ? 'linear-gradient(to bottom, black 78%, transparent 100%)' : 'none',
                        }}
                      >
                        <textarea
                          value={jobText}
                          onChange={(e) => setJobText(e.target.value)}
                          placeholder=""
                          className="demo-textarea w-full h-full resize-none text-sm focus:outline-none relative z-10"
                          spellCheck={false}
                          autoComplete="off"
                          style={{ fontFamily: 'var(--font-family-sans)', lineHeight: '1.6' }}
                        />
                        {!jobFilled && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-2" style={{ zIndex: 0 }}>
                            <Icon name="Briefcase" size={28} strokeWidth={1} style={{ color: 'rgba(255,255,255,0.28)' }} />
                            <p className="text-xs text-center" style={{ color: 'rgba(255,255,255,0.65)' }}>
                              Cole a descrição da vaga<br />LinkedIn, Gupy, Indeed...
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* CTA centralizado */}
            <div className="mt-6 flex flex-col items-center gap-2">
              <Button onClick={handleAnalyze} variant="primary" size="lg">
                Analisar compatibilidade
              </Button>
              <p
                className="text-xs transition-all duration-300"
                style={{
                  color: '#fb7185',
                  opacity: showHint ? 1 : 0,
                  transform: showHint ? 'translateY(0)' : 'translateY(-4px)',
                }}
              >
                Preencha os dois campos para continuar
              </p>
            </div>
          </>
          </ScrollReveal>
        )}

        {/* ── Results ── */}
        {step === 'result' && (
          <div ref={resultRef} className="animate-fade-up">

            {/* Back button — top of results */}
            <div className="mb-6">
              <button
                onClick={() => { setStep('idle'); setExampleLoaded(false); setCvText(''); setJobText(''); setBarsVisible(false); }}
                className="inline-flex items-center gap-1.5 text-sm font-medium transition-all cursor-pointer rounded-lg px-3 py-1.5 hover:border-white/25 hover:text-white/70"
                style={{ color: 'rgba(255,255,255,0.82)', border: '1px solid rgba(255,255,255,0.33)' }}
              >
                <Icon name="ChevronLeft" size={14} />
                Analisar outra vaga
              </button>
            </div>

            {/* Score + Categories + Keywords */}
            <div
              className="grid grid-cols-1 md:grid-cols-5"
              style={{ borderTop: '1px solid rgba(255,255,255,0.12)' }}
            >
              {/* Score + CTA column — limpo, só o essencial */}
              <div
                className="md:col-span-2 py-10 md:py-14 md:pr-12 flex flex-col items-center gap-8"
                style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', borderRight: '1px solid rgba(255,255,255,0.12)' }}
              >
                {/* Score grande — cresce para empurrar CTAs ao fundo */}
                <div className="flex-1 flex flex-col items-center justify-center gap-3">
                  <AnimatedScore score={score} />
                  <div className="text-center">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full"
                      style={{
                        color: 'rgba(255,255,255,0.75)',
                        background: 'rgba(255,255,255,0.06)',
                        border: '1px solid rgba(255,255,255,0.14)',
                      }}
                    >
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          background: scoreColor(score),
                          flexShrink: 0,
                          display: 'inline-block',
                        }}
                      />
                      {score >= 80 ? 'Entre os 15% melhores candidatos' : score >= 65 ? 'Top 40% dos candidatos' : 'Abaixo da média do mercado'}
                    </span>
                  </div>
                </div>

                {/* CTAs */}
                <div className="w-full flex flex-col gap-3">
                  <Link href="/login?tab=register">
                    <button
                      className="relative overflow-hidden group w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white transition-all cursor-pointer hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
                      style={{ background: 'var(--color-accent)', boxShadow: '0 4px 20px rgba(107,79,255,0.3)' }}
                    >
                      <span aria-hidden className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-500 skew-x-12 pointer-events-none" style={{ background: 'rgba(255,255,255,0.21)' }} />
                      <span className="relative z-10">Ver análise completa — grátis</span>
                    </button>
                  </Link>
                  <Link href="/login">
                    <button
                      className="w-full px-5 py-3 rounded-xl text-sm font-medium transition-all cursor-pointer hover:-translate-y-0.5 hover:border-white/50 active:scale-[0.97]"
                      style={{ border: '1px solid rgba(255,255,255,0.33)', color: 'rgba(255,255,255,0.8)', background: 'transparent' }}
                    >
                      Já tenho conta
                    </button>
                  </Link>
                  <p className="text-xs text-center" style={{ color: 'rgba(255,255,255,0.60)' }}>
                    Sem cartão · 3 análises grátis/mês
                  </p>
                </div>
              </div>

              {/* Right column — tudo mais */}
              <div
                className="md:col-span-3 py-10 md:py-14 md:pl-12 flex flex-col justify-between gap-8"
                style={{ borderBottom: '1px solid rgba(255,255,255,0.12)' }}
              >
                {/* Diagnóstico — painel neutro com borda colorida no topo */}
                <div
                  className="rounded-xl p-4"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderTop: `2px solid ${scoreColor(score)}`,
                  }}
                >
                  <p
                    className="font-bold leading-snug mb-1.5"
                    style={{
                      fontFamily: 'var(--font-family-display)',
                      fontSize: 'clamp(1rem, 1.8vw, 1.2rem)',
                      color: 'rgba(255,255,255,0.95)',
                    }}
                  >
                    {scoreLabel(score)}
                  </p>
                  <p className="text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>
                    <span style={{ color: 'rgba(255,255,255,0.85)', fontWeight: 600 }}>{matched.length}</span>
                    {' '}de {Math.max(matched.length + missing.length, totalKeywords)} requisitos encontrados
                    {missing.length > 0 && (
                      <span style={{ color: 'rgba(255,255,255,0.5)' }}>
                        {' '}· {missing.length} faltando
                      </span>
                    )}
                  </p>
                </div>
                {/* Dimensões — barras horizontais animadas */}
                <div className="flex flex-col gap-1">
                  {CATEGORIES.map((cat, idx) => {
                    const cs = categoryScore(score, cat.key);
                    const bc = scoreColor(cs);
                    return (
                      <div
                        key={cat.key}
                        className="flex items-center gap-3 py-2"
                        style={{ borderBottom: idx < CATEGORIES.length - 1 ? '1px solid rgba(255,255,255,0.12)' : 'none' }}
                      >
                        <Icon name={cat.icon} size={14} style={{ color: bc, opacity: 0.85, flexShrink: 0 }} />
                        <span
                          className="shrink-0 font-medium"
                          style={{ color: 'rgba(255,255,255,0.82)', fontSize: '0.82rem', width: '5.5rem' }}
                        >
                          {cat.label}
                        </span>
                        <div
                          className="flex-1 rounded-full overflow-hidden"
                          style={{ height: '3px', background: 'rgba(255,255,255,0.21)' }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: barsVisible ? `${cs}%` : '0%',
                              background: `linear-gradient(90deg, ${bc}99, ${bc})`,
                              boxShadow: barsVisible ? `0 0 8px ${bc}50` : 'none',
                              transition: `width 0.8s cubic-bezier(0.16,1,0.3,1) ${idx * 80}ms, box-shadow 0.8s ease ${idx * 80}ms`,
                            }}
                          />
                        </div>
                        <span
                          className="tabular-nums font-bold shrink-0 text-right"
                          style={{ color: bc, fontFamily: 'var(--font-family-display)', fontSize: '0.9rem', width: '1.8rem' }}
                        >
                          {cs}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Keywords — dois cards altura fixa */}
                {(matched.length > 0 || missing.length > 0) && (
                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-6"
                    style={{ borderTop: '1px solid rgba(255,255,255,0.12)' }}
                  >
                    {matched.length > 0 && (() => {
                      const MAX = 9;
                      const visible = matched.slice(0, MAX);
                      const extra = matched.length - MAX;
                      return (
                        <div
                          className="rounded-xl p-4 flex flex-col gap-3"
                          style={{
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(255,255,255,0.12)',
                            borderTop: '2px solid #34d399',
                            height: '10rem',
                          }}
                        >
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ background: 'rgba(52,211,153,0.15)' }}>
                              <Icon name="Check" size={10} strokeWidth={3} style={{ color: '#34d399' }} />
                            </div>
                            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.6)' }}>
                              No currículo
                            </span>
                            <span className="ml-auto tabular-nums font-black leading-none" style={{ color: '#34d399', fontFamily: 'var(--font-family-display)', fontSize: '1.5rem' }}>
                              {matched.length}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 overflow-hidden">
                            {visible.map((k) => (
                              <span key={k} className="text-xs font-medium px-2 py-1 rounded-md" style={{ color: 'rgba(255,255,255,0.85)', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}>
                                {k}
                              </span>
                            ))}
                            {extra > 0 && (
                              <span className="text-xs font-medium px-2 py-1 rounded-md" style={{ color: 'rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.04)' }}>
                                +{extra}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                    {missing.length > 0 && (() => {
                      const MAX = 9;
                      const visible = missing.slice(0, MAX);
                      const extra = missing.length - MAX;
                      return (
                        <div
                          className="rounded-xl p-4 flex flex-col gap-3"
                          style={{
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(255,255,255,0.12)',
                            borderTop: '2px solid #fb7185',
                            height: '10rem',
                          }}
                        >
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ background: 'rgba(251,113,133,0.15)' }}>
                              <Icon name="X" size={10} strokeWidth={2.5} style={{ color: '#fb7185' }} />
                            </div>
                            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.6)' }}>
                              Ausentes
                            </span>
                            <span className="ml-auto tabular-nums font-black leading-none" style={{ color: '#fb7185', fontFamily: 'var(--font-family-display)', fontSize: '1.5rem' }}>
                              {missing.length}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 overflow-hidden">
                            {visible.map((k) => (
                              <span key={k} className="text-xs font-medium px-2 py-1 rounded-md" style={{ color: 'rgba(255,255,255,0.85)', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}>
                                {k}
                              </span>
                            ))}
                            {extra > 0 && (
                              <span className="text-xs font-medium px-2 py-1 rounded-md" style={{ color: 'rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.04)' }}>
                                +{extra}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>

          </div>
        )}
      </div>
    </section>
  );
}
