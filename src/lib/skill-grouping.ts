import type { SkillGroup } from '@/lib/types';

export type { SkillGroup };

export type SkillDisplayGroup = Pick<SkillGroup, 'name' | 'skills'>;

// Padrões por categoria — usados no agrupamento automático
const CATEGORY_PATTERNS: { name: string; patterns: RegExp[] }[] = [
  {
    name: 'Linguagens & Runtimes',
    patterns: [
      /^java$/i, /^kotlin$/i, /^scala$/i, /^python$/i, /^javascript$/i,
      /^typescript$/i, /^golang?$/i, /^rust$/i, /^c#$/i, /^solidity$/i,
      /^ruby$/i, /^php$/i, /^swift$/i, /^dart$/i, /^c\+\+$/i,
      /^elixir$/i, /^clojure$/i, /^groovy$/i,
    ],
  },
  {
    name: 'Frontend & Mobile',
    patterns: [
      /^react/i, /^vue/i, /^angular/i, /next\.?js/i, /nuxt\.?js/i,
      /^html/i, /^css$/i, /^sass$/i, /^tailwind/i, /^bootstrap/i,
      /^react native/i, /^flutter/i, /^android/i, /^ios/i,
    ],
  },
  {
    name: 'Backend & APIs',
    patterns: [
      /spring/i, /^node/i, /^express/i, /nest\.?js/i, /^django/i,
      /^fastapi/i, /^flask/i, /^laravel/i, /^rails/i, /\.net/i,
      /^quarkus/i, /^micronaut/i, /^hibernate/i, /\brest\b/i,
      /^graphql/i, /api design/i, /openapi/i, /swagger/i,
      /api para integra/i, /integra[çc][aã]o de sistemas/i,
    ],
  },
  {
    name: 'Cloud & Infraestrutura',
    patterns: [
      /^aws$/i, /amazon web/i, /^azure/i, /^gcp$/i, /google cloud/i,
      /^docker/i, /^kubernetes$/i, /^k8s$/i, /^helm$/i, /^terraform/i,
      /^ansible/i, /\becs\b/i, /\beks\b/i, /^lambda/i, /\bec2\b/i,
      /\bs3\b/i, /cloudwatch/i, /^fargate/i,
    ],
  },
  {
    name: 'Dados & Mensageria',
    patterns: [
      /postgresql/i, /^mysql/i, /^oracle$/i, /sql server/i,
      /^mongodb/i, /^dynamodb/i, /^redis/i, /^cassandra/i,
      /^kafka/i, /^rabbitmq/i, /\bsqs\b/i, /\bsns\b/i,
      /^activemq/i, /^elasticsearch/i, /nosql/i, /relational database/i,
      /^sql$/i, /\bbi\b/i, /power ?bi/i, /^tableau/i, /^looker/i,
      /^excel/i, /google sheets/i, /data analytics/i, /\betl\b/i,
      /data warehouse/i, /big data/i,
    ],
  },
  {
    name: 'Arquitetura & Engenharia',
    patterns: [
      /microservice/i, /microsservi/i, /api design/i, /openapi/i, /swagger/i,
      /\brest\b/i, /^graphql/i, /solid principle/i, /^solid$/i,
      /design pattern/i, /event.driven/i, /distributed system/i,
      /escalabilidade/i, /scalabilit/i, /clean architecture/i,
      /\bddd\b/i, /\btdd\b/i, /\bcqrs\b/i, /event sourcing/i,
      /api para integra/i, /integra[çc][aã]o de sistemas/i,
    ],
  },
  {
    name: 'DevOps & Qualidade',
    patterns: [
      /ci\/cd/i, /^git\b/i, /\bdevops\b/i, /prometheus/i, /^grafana/i,
      /^jenkins/i, /github actions/i, /^gitlab/i, /code review/i,
      /revis[aã]o de c[oó]digo/i, /testes unit[aá]ri/i, /unit test/i,
      /^sonarqube/i, /\bsre\b/i, /monitoramento/i,
      /automa[çc][aã]o de deploy/i, /git.based/i,
      /^maven$/i, /^gradle$/i, /^junit/i, /^mockito/i, /^testcontainers/i,
    ],
  },
  {
    name: 'Blockchain',
    patterns: [
      /blockchain/i, /^ethereum/i, /r3 corda/i, /^hyperledger/i,
      /^web3/i, /smart contract/i, /private blockchain/i,
    ],
  },
  {
    name: 'Produto & Design',
    patterns: [
      /product/i, /produto/i, /^figma$/i, /design system/i, /\bux\b/i,
      /\bui\b/i, /user experience/i, /user interface/i, /prototip/i,
      /^canva$/i, /^photoshop$/i, /^illustrator$/i, /^miro$/i,
      /discovery/i, /roadmap/i, /prioriza/i,
    ],
  },
  {
    name: 'Marketing & Vendas',
    patterns: [
      /marketing/i, /\bseo\b/i, /\bsem\b/i, /copywriting/i, /\bcrm\b/i,
      /vendas/i, /sales/i, /prospec/i, /negocia/i, /funil/i,
      /inside sales/i, /social media/i, /growth/i, /e-commerce/i,
    ],
  },
  {
    name: 'Atendimento & Operações',
    patterns: [
      /atendimento/i, /suporte/i, /customer success/i, /\bcs\b/i,
      /operacional/i, /operações/i, /operacoes/i, /compras/i, /estoque/i, /log[ií]stica/i,
      /administr/i, /nota fiscal/i, /nfs?e/i, /emiss[aã]o/i,
      /cota[çc][aã]o/i, /fornecedor/i, /cadastro/i, /regulariza/i,
      /mei\b/i, /\bdas\b/i, /relat[oó]rio/i, /word/i, /power ?point/i,
      /google docs/i, /pacote office/i, /^office$/i,
    ],
  },
  {
    name: 'Finanças & Compliance',
    patterns: [
      /finance/i, /cont[aá]bil/i, /contabilidade/i, /compliance/i,
      /auditoria/i, /controladoria/i, /fiscal/i, /tribut/i,
      /or[çc]amento/i, /concilia/i, /fluxo de caixa/i,
    ],
  },
  {
    name: 'Pessoas & Liderança',
    patterns: [
      /lideran/i, /gest[aã]o/i, /mentoria/i, /stakeholder/i,
      /comunica/i, /colabora/i, /\bagile\b/i, /^scrum$/i,
      /autonomia/i, /resolu[çc][aã]o de problemas/i, /treinamento/i,
      /recrutamento/i, /people/i, /\bhr\b/i, /recursos humanos/i,
    ],
  },
];

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

function normalizeSkillKey(skill: string): string {
  return skill.trim().toLowerCase();
}

/** Classifica uma lista flat em grupos determinísticos para exibição. */
export function groupSkillsForDisplay(skills: string[]): SkillDisplayGroup[] {
  const assigned = new Set<string>();
  const groups: SkillDisplayGroup[] = [];
  const cleanSkills = skills.map((s) => s.trim()).filter(Boolean);

  for (const cat of CATEGORY_PATTERNS) {
    const matched = cleanSkills.filter(
      (s) => !assigned.has(normalizeSkillKey(s)) && cat.patterns.some((p) => p.test(s)),
    );
    if (matched.length > 0) {
      matched.forEach((s) => assigned.add(normalizeSkillKey(s)));
      groups.push({ name: cat.name, skills: matched });
    }
  }

  const rest = cleanSkills.filter((s) => !assigned.has(normalizeSkillKey(s)));
  if (rest.length > 0) {
    groups.push({ name: 'Outras', skills: rest });
  }

  return groups;
}

/** Classifica automaticamente uma lista flat em grupos por domínio. */
export function autoGroupSkills(skills: string[]): SkillGroup[] {
  return groupSkillsForDisplay(skills).map((group) => ({ id: uid(), ...group }));
}

/** Achata grupos de volta para uma lista plana (para salvar no backend). Deduplica por lowercase. */
export function flattenGroups(groups: SkillGroup[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const g of groups) {
    for (const s of g.skills) {
      const key = s.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(s);
      }
    }
  }
  return result;
}

export function makeGroup(name = 'Nova categoria'): SkillGroup {
  return { id: uid(), name, skills: [] };
}

const SOFT_PATTERNS = [
  /lideran/i, /gest[aã]o/i, /mentoria/i, /comunica/i, /colabora/i,
  /trabalho em equipe/i, /teamwork/i, /proatividade/i, /autonomia/i,
  /resolu[çc][aã]o de problemas/i, /problem.solv/i, /adaptabilidade/i,
  /criatividade/i, /flexibilidade/i, /organiza/i, /relacionamento/i,
  /empatia/i, /intelig[eê]ncia emocional/i, /emotional intelligence/i,
  /negoci/i, /persuas[aã]o/i, /persuasion/i, /facilita/i, /treinamento/i,
  /stakeholder/i, /\bscrum master\b/i, /\bcoach/i, /recrutamento/i,
  /^soft skills?$/i,
];

export function isSoftSkill(skill: string): boolean {
  return SOFT_PATTERNS.some((p) => p.test(skill));
}

/** Divide uma lista flat em dois grupos: Técnicas e Comportamentais. */
export function splitTechnicalSoft(skills: string[]): SkillGroup[] {
  return [
    { ...makeGroup('Técnicas'),        skills: skills.filter((s) => !isSoftSkill(s)) },
    { ...makeGroup('Comportamentais'), skills: skills.filter(isSoftSkill) },
  ];
}

// ── Persistência localStorage ───────────────────────────────────────────────

const storageKey = (resumeId: string) => `cvstriker:skill-groups:${resumeId}`;

export function loadSkillGroups(resumeId: string): SkillGroup[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(storageKey(resumeId));
    return raw ? (JSON.parse(raw) as SkillGroup[]) : null;
  } catch {
    return null;
  }
}

export function saveSkillGroups(resumeId: string, groups: SkillGroup[]): void {
  try {
    localStorage.setItem(storageKey(resumeId), JSON.stringify(groups));
  } catch {}
}

export function clearSkillGroups(resumeId: string): void {
  try {
    localStorage.removeItem(storageKey(resumeId));
  } catch {}
}
