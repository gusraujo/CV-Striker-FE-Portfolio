import type { Candidate, Experience, Education, Language, LanguageLevel } from '@/lib/types';

// ── Regexes ────────────────────────────────────────────────────────────────

const RE_EMAIL    = /[\w.+%-]+@[\w-]+\.[\w.]{2,}/i;
const RE_PHONE    = /(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)(?:9\s?)?\d{4}[-.\s]?\d{4}/;
const RE_LINKEDIN = /linkedin\.com\/in\/([\w-]+)/i;
const RE_GITHUB   = /github\.com\/([\w-]+)/i;

// Regex como literal para garantir que – e — sejam tratados corretamente
// Prefixo opcional: nome do mês (por extenso ou abreviado, PT-BR/EN) OU dígito(s)+/
// Exige faixa de datas: YYYY–YYYY ou Mês YYYY–Presente
// O "/" obrigatório após dígito evita consumir os primeiros dígitos do ano
const RE_DATE_RANGE = /(?:(?:jan(?:eiro)?|fev(?:ereiro)?|mar(?:ço|co)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?|january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}\/)\s*)?(\d{4})\s*[-–—]\s*(?:(?:jan(?:eiro)?|fev(?:ereiro)?|mar(?:ço|co)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?|january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}\/)\s*)?(\d{4}|presente|atual|current|present)\b/i;

// Regex para extrair nomes de mês (usado dentro de parseExperiences)
const RE_MONTH_NAMES = /\b(jan(?:eiro)?|fev(?:ereiro)?|mar(?:ço|co)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?|january|february|march|april|may|june|july|august|september|october|november|december)\b/gi;

// Mapeamento de número de mês para abreviação
const MONTH_NUMBERS: Record<string, string> = {
  '1':'Jan','2':'Fev','3':'Mar','4':'Abr','5':'Mai','6':'Jun',
  '7':'Jul','8':'Ago','9':'Set','10':'Out','11':'Nov','12':'Dez',
  '01':'Jan','02':'Fev','03':'Mar','04':'Abr','05':'Mai','06':'Jun',
  '07':'Jul','08':'Ago','09':'Set',
};

// Palavras que indicam início de seção — para segmentar o texto
const SECTION_HEADERS = [
  /^(experi[eê]nci[ao]s?|experience|histórico profissional|trajetória|career)/i,
  /^(forma[çc][ãa]o|educa[çc][ãa]o|education|acad[eê]mico)/i,
  /^(habilidades|skills|compet[eê]ncias|tecnologias|conhecimentos)/i,
  /^(projetos|projects)/i,
  /^(certificad[oa]s?|certifica[çc][ãa]o|awards|prêmios)/i,
  /^(idiomas?|languages?|l[íi]nguas?)/i,
  /^(resumo|summary|perfil|objetivo|sobre mim|about)/i,
];

// Tech keywords para detectar skills técnicas fora de seção dedicada
const TECH_KEYWORDS = new Set([
  'javascript','typescript','python','java','kotlin','swift','go','golang','rust','c#','c++','ruby','php','scala',
  'react','next.js','nextjs','vue','angular','svelte','node.js','nodejs','express','fastapi','django','spring',
  'docker','kubernetes','aws','gcp','azure','terraform','linux','git','postgresql','mysql','mongodb','redis',
  'html','css','tailwind','graphql','rest','api','sql','nosql','microservices','ci/cd','devops',
  'pandas','numpy','pytorch','tensorflow','llm','machine learning','deep learning','data science',
  'flutter','dart','firebase','supabase','prisma','jest','vitest','playwright','selenium',
  'figma','power bi','tableau','excel','vba','salesforce','sap',
]);

// Soft/comportamentais keywords (PT-BR e EN)
const SOFT_KEYWORDS = new Set([
  'liderança','leadership',
  'comunicação','communication',
  'trabalho em equipe','teamwork','team work',
  'proatividade','proactivity','proactive',
  'criatividade','creativity','creative',
  'resolução de problemas','problem solving','problem-solving',
  'adaptabilidade','adaptability','adaptable',
  'inteligência emocional','emotional intelligence',
  'pensamento crítico','critical thinking',
  'gestão de tempo','time management',
  'colaboração','collaboration',
  'empatia','empathy',
  'resiliência','resilience',
  'organização','organization',
  'foco em resultados','results-oriented','orientação a resultados',
  'autonomia','autonomy',
  'iniciativa','initiative',
  'flexibilidade','flexibility',
  'negociação','negotiation',
  'persuasão','persuasion',
  'escuta ativa','active listening',
  'mentoria','mentoring','coaching',
  'inovação','innovation','innovative',
  'tomada de decisão','decision making','decision-making',
  'gestão de conflitos','conflict resolution',
  'atenção aos detalhes','attention to detail',
  'multitarefa','multitasking',
  'autogestão','self-management',
  'responsabilidade','accountability',
  'ética','ethics',
  'curiosidade','curiosity',
  'empreendedorismo','entrepreneurship',
  'planejamento','planning',
  'visão estratégica','strategic thinking','strategic vision',
  'relacionamento interpessoal','interpersonal skills',
]);

const SKILL_DISPLAY_OVERRIDES: Record<string, string> = {
  aws: 'AWS',
  sql: 'SQL',
  'ci/cd': 'CI/CD',
  'power bi': 'Power BI',
  typescript: 'TypeScript',
  javascript: 'JavaScript',
  'node.js': 'Node.js',
  'next.js': 'Next.js',
  hubspot: 'HubSpot',
  github: 'GitHub',
  postgresql: 'PostgreSQL',
  mysql: 'MySQL',
  mongodb: 'MongoDB',
};

const PRESENT_WORDS = new Set(['presente', 'atual', 'current', 'present']);
const BR_STATES = new Set(['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO']);

// ── Helpers ────────────────────────────────────────────────────────────────

function lines(text: string): string[] {
  return text.split(/\n/).map(l => l.trim()).filter(Boolean);
}

function extractSection(text: string, headerPattern: RegExp): string {
  const allLines = lines(text);
  let start = -1;
  for (let i = 0; i < allLines.length; i++) {
    if (headerPattern.test(allLines[i])) { start = i + 1; break; }
  }
  if (start === -1) return '';

  const sectionLines: string[] = [];
  for (let i = start; i < allLines.length; i++) {
    if (SECTION_HEADERS.some(re => re.test(allLines[i]))) break;
    sectionLines.push(allLines[i]);
  }
  return sectionLines.join('\n');
}

// Extrai seção preservando linhas vazias (usadas como separadores em experiências)
function extractSectionRaw(text: string, headerPattern: RegExp): string {
  const allLines = text.split('\n').map(l => l.trim());
  let start = -1;
  for (let i = 0; i < allLines.length; i++) {
    if (allLines[i] && headerPattern.test(allLines[i])) { start = i + 1; break; }
  }
  if (start === -1) return '';

  const sectionLines: string[] = [];
  for (let i = start; i < allLines.length; i++) {
    if (allLines[i] && SECTION_HEADERS.some(re => re.test(allLines[i]))) break;
    sectionLines.push(allLines[i]);
  }
  return sectionLines.join('\n');
}

// ── Personal info ──────────────────────────────────────────────────────────

function toTitleCase(str: string): string {
  const particles = new Set(['da', 'de', 'do', 'das', 'dos', 'e', 'e']);
  return str.toLowerCase().replace(/\S+/g, (word, offset) =>
    offset === 0 || !particles.has(word)
      ? word.charAt(0).toUpperCase() + word.slice(1)
      : word,
  );
}

function parseName(text: string, knownEmail: string): string {
  const firstLines = lines(text).slice(0, 8);
  for (const line of firstLines) {
    if (line.length < 5 || line.length > 70) continue;
    if (RE_EMAIL.test(line) || RE_PHONE.test(line)) continue;
    if (/http|linkedin|github|@/i.test(line)) continue;
    if (/\d{2}\/\d{2}|\d{4}/.test(line)) continue;
    if (line === knownEmail) continue;
    // Nome title case com partículas opcionais: "João da Silva"
    if (/^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+(?: (?:d[aeo]s? )?[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+)+/.test(line)) {
      return line;
    }
    // Nome em CAIXA ALTA: "JOÃO DA SILVA" → converte para Title Case
    if (/^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ]{2,}(?: [A-ZÁÀÂÃÉÊÍÓÔÕÚÇ]{2,})+$/.test(line)) {
      return toTitleCase(line);
    }
  }
  return '';
}

function parseLocation(text: string): string {
  for (const line of lines(text).slice(0, 12)) {
    const match = line.match(/^([A-ZÁÀÂÃÉÊÍÓÔÕÚÇa-záàâãéêíóôõúç]+(?:\s[A-ZÁÀÂÃÉÊÍÓÔÕÚÇa-záàâãéêíóôõúç]+)*)\s*,\s*([A-Z]{2})$/);
    if (match && BR_STATES.has(match[2])) return `${match[1].trim()}, ${match[2]}`;
  }
  return '';
}

// ── Skills ─────────────────────────────────────────────────────────────────

function capitalizeSkill(skill: string): string {
  const trimmed = skill.trim();
  const normalized = trimmed.toLowerCase();
  if (SKILL_DISPLAY_OVERRIDES[normalized]) return SKILL_DISPLAY_OVERRIDES[normalized];
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function isSoftSkill(item: string): boolean {
  return SOFT_KEYWORDS.has(item.toLowerCase());
}

function splitSkillLine(raw: string): string[] {
  return raw
    .split(/[,;|•·▪]+/)
    .map(s => s.replace(/^\s*[-•·▪✓→]\s*/, '').trim())
    .filter(
      s =>
        s.length > 1 &&
        s.length < 50 &&
        !/^\d+$/.test(s) &&
        !/^(nível|level|básico|intermediário|avançado|fluente)/i.test(s),
    );
}

function extractSkillItems(sectionText: string): string[] {
  const items: string[] = [];
  for (const line of lines(sectionText)) {
    // Ignora prefixos de label como "Técnicas:" ou "Comportamentais:"
    const content = line.replace(/^[^:]{1,30}:\s*/, '');
    items.push(...splitSkillLine(content).filter(Boolean));
  }
  return items;
}

function parseSkills(text: string): { technical: string[]; soft: string[] } {
  const technical = new Map<string, string>();
  const soft = new Map<string, string>();

  const addTechnical = (value: string) => {
    const normalized = value.trim().toLowerCase();
    if (!normalized) return;
    technical.set(normalized, capitalizeSkill(value.trim()));
  };

  const addSoft = (value: string) => {
    const normalized = value.trim().toLowerCase();
    if (!normalized) return;
    soft.set(normalized, capitalizeSkill(value.trim()));
  };

  // 1. Seções dedicadas têm prioridade — tudo que estiver nelas vai direto
  const techSection = extractSection(text, /^(habilidades t[eé]cnicas?|technical skills?|tecnologias|conhecimentos t[eé]cnicos?)/i);
  if (techSection) {
    for (const item of extractSkillItems(techSection)) addTechnical(item);
  }

  const softSection = extractSection(text, /^(habilidades comportamentais?|soft skills?|compet[eê]ncias comportamentais?|habilidades interpessoais?)/i);
  if (softSection) {
    for (const item of extractSkillItems(softSection)) addSoft(item);
  }

  // 2. Seção genérica: detecta linhas com prefixo "Técnicas:" / "Comportamentais:"
  //    e classifica o restante por SOFT_KEYWORDS
  const genericSection = extractSection(text, /^(habilidades|skills|compet[eê]ncias|conhecimentos)(?!\s+t[eé]cnicas?|\s+comportamentais?)/i);
  if (genericSection) {
    for (const line of lines(genericSection)) {
      const labelMatch = line.match(/^([^:]{1,30}):\s*(.+)$/);
      if (labelMatch) {
        const label = labelMatch[1].toLowerCase();
        const items = splitSkillLine(labelMatch[2]);
        const isTechLabel = /t[eé]cnic|technical|tecnolog|conhecimento/i.test(label);
        const isSoftLabel = /comportament|soft|interpessoal/i.test(label);
        for (const item of items) {
          if (isSoftLabel || (!isTechLabel && isSoftSkill(item))) {
            addSoft(item);
          } else {
            addTechnical(item);
          }
        }
      } else {
        for (const item of splitSkillLine(line)) {
          if (isSoftSkill(item)) {
            addSoft(item);
          } else {
            addTechnical(item);
          }
        }
      }
    }
  }

  // 3. Varre o texto completo para tech keywords conhecidas não capturadas acima
  for (const keyword of TECH_KEYWORDS) {
    const re = new RegExp(`\\b${keyword.replace(/[.+]/g, '\\$&')}\\b`, 'i');
    if (re.test(text)) addTechnical(keyword);
  }

  // 4. Varre o texto completo para soft keywords conhecidas não capturadas acima
  for (const keyword of SOFT_KEYWORDS) {
    const re = new RegExp(`\\b${keyword.replace(/[-]/g, '\\$&')}\\b`, 'i');
    if (re.test(text)) addSoft(keyword);
  }

  return {
    technical: [...technical.values()].slice(0, 35),
    soft:      [...soft.values()].slice(0, 20),
  };
}

// ── Experiences ────────────────────────────────────────────────────────────

const MONTHS_PT: Record<string, string> = {
  jan:'Jan',janeiro:'Jan',
  fev:'Fev',fevereiro:'Fev',
  mar:'Mar',março:'Mar',marco:'Mar',
  abr:'Abr',abril:'Abr',
  mai:'Mai',maio:'Mai',
  jun:'Jun',junho:'Jun',
  jul:'Jul',julho:'Jul',
  ago:'Ago',agosto:'Ago',
  set:'Set',setembro:'Set',
  out:'Out',outubro:'Out',
  nov:'Nov',novembro:'Nov',
  dez:'Dez',dezembro:'Dez',
  january:'Jan',february:'Fev',march:'Mar',april:'Abr',may:'Mai',june:'Jun',
  july:'Jul',august:'Ago',september:'Set',october:'Out',november:'Nov',december:'Dez',
};

function parseExperiences(text: string): Experience[] {
  // Usa extração raw para preservar linhas vazias (separadores entre experiências)
  const section = extractSectionRaw(text, /^(experi[eê]nci[ao]s?|experience|histórico profissional)/i);
  if (!section) return [];

  const experiences: Experience[] = [];
  const expLines = section.split('\n').map(l => l.trim());

  let current: Partial<Experience> | null = null;
  const descriptions: string[] = [];
  let pendingLines: string[] = []; // linhas de empresa/cargo antes da linha de datas
  let afterBlankLine = false;

  const flush = () => {
    if (current?.company || current?.role) {
      experiences.push({
        company:      current.company    ?? '',
        role:         current.role       ?? '',
        startMonth:   current.startMonth ?? '',
        startYear:    current.startYear  ?? '',
        endMonth:     current.endMonth   ?? '',
        endYear:      current.endYear    ?? '',
        description:  [...descriptions],
        technologies: [],
      });
    }
    current = null;
    descriptions.length = 0;
  };

  for (const line of expLines) {
    // Linha vazia: marcador de separação entre experiências
    if (!line) {
      if (current) afterBlankLine = true;
      continue;
    }

    const dateMatch = RE_DATE_RANGE.exec(line);

    if (dateMatch) {
      // Linha de datas encontrada: fecha experiência anterior e inicia nova
      flush();
      current = {};
      afterBlankLine = false;

      // Usa linhas pendentes como empresa e cargo
      if (pendingLines.length >= 2) {
        current.role    = pendingLines[0];
        current.company = pendingLines[1];
      } else if (pendingLines.length === 1) {
        // Tenta dividir "Cargo — Empresa" ou "Cargo - Empresa" em uma linha só
        const roleCompanyMatch = pendingLines[0].match(/^(.+?)\s*[—–]\s*(.+)$/);
        if (roleCompanyMatch) {
          current.role    = roleCompanyMatch[1].trim();
          current.company = roleCompanyMatch[2].trim();
        } else {
          current.company = pendingLines[0];
        }
      }
      pendingLines = [];

      // Extrai anos
      current.startYear = dateMatch[1];
      const endRaw = dateMatch[2].toLowerCase();
      current.endYear = PRESENT_WORDS.has(endRaw) ? '' : endRaw;

      // Extrai meses — nome por extenso ou número (7/2023)
      const monthWordMatches = [...line.matchAll(RE_MONTH_NAMES)];
      if (monthWordMatches[0]) current.startMonth = MONTHS_PT[monthWordMatches[0][0].toLowerCase()] ?? '';
      if (monthWordMatches[1]) current.endMonth   = MONTHS_PT[monthWordMatches[1][0].toLowerCase()] ?? '';

      // Extrai mês numérico se não encontrou por nome: "7/2023 — 9/2025"
      if (!current.startMonth || !current.endMonth) {
        const numMatches = [...line.matchAll(/\b(\d{1,2})\/\d{4}/g)];
        if (numMatches[0] && !current.startMonth) current.startMonth = MONTH_NUMBERS[numMatches[0][1]] ?? MONTH_NUMBERS[String(Number(numMatches[0][1]))] ?? '';
        if (numMatches[1] && !current.endMonth)   current.endMonth   = MONTH_NUMBERS[numMatches[1][1]] ?? MONTH_NUMBERS[String(Number(numMatches[1][1]))] ?? '';
      }

      // Texto restante na linha de datas pode ser empresa ou cargo
      const remaining = line
        .replace(RE_DATE_RANGE, '')
        .replace(/\b(presente|atual|current|present)\b/gi, '')
        .replace(/[|\-–—\/]+/g, ' ')
        .trim();
      if (remaining.length > 1) {
        if (!current.company) current.company = remaining;
        else if (!current.role) current.role = remaining;
      }

    } else if (afterBlankLine && line.length < 80 && !/^\s*[-•·▪✓→]/.test(line)) {
      // Linha curta após linha em branco: provavelmente início de nova empresa
      flush();
      pendingLines = [line];
      afterBlankLine = false;

    } else if (current) {
      // Dentro de uma experiência
      if (!current.role && line.length < 80 && !/^\s*[-•·▪✓→]/.test(line)) {
        current.role = line;
      } else {
        descriptions.push(line.replace(/^\s*[-•·▪✓→]\s*/, '').trim());
      }
      afterBlankLine = false;

    } else {
      // Antes da primeira experiência: bufferiza possíveis linhas de empresa/cargo
      if (line.length < 80 && line.length > 2 && !/^\s*[-•·▪✓→]/.test(line)) {
        pendingLines.push(line);
      }
    }
  }
  flush();

  return experiences.slice(0, 10);
}

// ── Education ──────────────────────────────────────────────────────────────

const DEGREE_KEYWORDS = /\b(bacharelado|licenciatura|tecnólogo|mestrado|doutorado|mba|pós-graduação|bachelor|master|phd|engineering|ciências|computação|sistemas|administração|economia|direito|análise|desenvolvimento)\b/i;

function parseEducation(text: string): Education[] {
  const section = extractSection(text, /^(forma[çc][ãa]o|educa[çc][ãa]o|education|acad[eê]mico)/i);
  if (!section) return [];

  const educations: Education[] = [];
  const edLines = lines(section);
  let current: Partial<Education> | null = null;

  const flush = () => {
    if (current?.institution || current?.degree) {
      educations.push({
        institution:  current.institution  ?? '',
        degree:       current.degree       ?? '',
        fieldOfStudy: current.fieldOfStudy ?? '',
        startMonth: '', startYear: current.startYear ?? '',
        endMonth:   '', endYear:   current.endYear   ?? '',
      });
    }
  };

  for (const line of edLines) {
    const yearMatch = line.match(/\b(19|20)\d{2}\b/g);
    if (DEGREE_KEYWORDS.test(line)) {
      flush();
      current = { degree: line };
      if (yearMatch) {
        current.startYear = yearMatch[0];
        current.endYear   = yearMatch[1] ?? '';
      }
    } else if (current && !current.institution && line.length < 100) {
      current.institution = line;
      if (yearMatch && !current.startYear) {
        current.startYear = yearMatch[0];
        current.endYear   = yearMatch[1] ?? '';
      }
    } else if (current && yearMatch && !current.startYear) {
      current.startYear = yearMatch[0];
      current.endYear   = yearMatch[1] ?? '';
    } else if (current && !current.fieldOfStudy && line.length < 80) {
      current.fieldOfStudy = line;
    }
  }
  flush();

  return educations.slice(0, 5);
}

// ── Languages ──────────────────────────────────────────────────────────────

const LEVEL_PATTERNS: { pattern: RegExp; level: LanguageLevel }[] = [
  { pattern: /nativ|mother\s*tongue/i, level: 'NATIVO' },
  { pattern: /fluent|fluente/i, level: 'FLUENTE' },
  { pattern: /avan[cç]|advanced|c[12]/i, level: 'AVANCADO' },
  { pattern: /interm|b[12]/i, level: 'INTERMEDIARIO' },
  { pattern: /b[aá]sic|basic|a[12]/i, level: 'BASICO' },
];

function detectLevel(raw: string): LanguageLevel | null {
  for (const { pattern, level } of LEVEL_PATTERNS) {
    if (pattern.test(raw)) return level;
  }
  return null;
}

function parseLanguages(text: string): Language[] {
  const section = extractSection(text, /^(idiomas?|languages?|l[íi]nguas?)/i);
  if (!section) return [];
  return lines(section)
    .filter(l => l.length < 60)
    .slice(0, 8)
    .map((raw) => {
      const level = detectLevel(raw);
      const name = raw.replace(/[-–—:|]\s*(nativ|fluent|fluente|avan[cç]|advanced|interm|b[aá]sic|basic|c[12]|b[12]|a[12]|mother\s*tongue)[^\s]*/gi, '').trim();
      return { name: name || raw.trim(), level };
    });
}

// ── Summary ────────────────────────────────────────────────────────────────

function parseSummary(text: string): string {
  const section = extractSection(text, /^(resumo|summary|perfil|objetivo|sobre mim|about)/i);
  if (section) return section.slice(0, 500);

  // Fallback: primeiro parágrafo longo ANTES de qualquer cabeçalho de seção
  const allLines = lines(text);
  for (const line of allLines) {
    if (SECTION_HEADERS.some(re => re.test(line))) break;
    if (line.length > 80) return line.slice(0, 500);
  }
  return '';
}

// ── Main export ────────────────────────────────────────────────────────────

export function parseResumeText(text: string, userEmail?: string): Candidate {
  const email    = text.match(RE_EMAIL)?.[0]    ?? userEmail ?? '';
  const phone    = text.match(RE_PHONE)?.[0]    ?? '';
  const linkedin = text.match(RE_LINKEDIN)?.[0] ?? '';
  const github   = text.match(RE_GITHUB)?.[0]   ?? '';
  const name     = parseName(text, email);
  const location = parseLocation(text);
  const summary  = parseSummary(text);

  const skills = parseSkills(text);

  return {
    id: null,
    personalInfo: { name, email, phone, location, linkedin, github },
    summary,
    skills,
    experiences: parseExperiences(text),
    education:   parseEducation(text),
    certifications: [],
    awards:      [],
    languages:   parseLanguages(text),
    projects:    [],
  };
}
