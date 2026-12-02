export const WELCOME_CREDITS = 3;

// Constants for CV Striker design system
export const COLORS = {
  bg: '#f5f4ff',
  accent: '#6b4fff',
  accentDark: '#5a3dee',
  orange: '#f59e0b',
  sage: '#22c55e',
  sageLightSage: '#4ade80',
  sky: '#4a90d9',
  dark: '#2a1d6e',
  light: '#ede9ff',
  border: '#ddd9f2',
};

export const SPACING = {
  xs: '0.5rem',
  sm: '1rem',
  md: '1.5rem',
  lg: '2rem',
  xl: '3rem',
  '2xl': '4rem',
};

export const BORDER_RADIUS = {
  xs: '0.5rem',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2.5rem',
};

export const SHADOWS = {
  sm: '0 2px 8px rgba(107, 79, 255, 0.08)',
  md: '0 4px 16px rgba(107, 79, 255, 0.12)',
  lg: '0 8px 32px rgba(107, 79, 255, 0.15)',
};

export const ANIMATION_TIMINGS = {
  fast: '0.2s',
  normal: '0.3s',
  slow: '0.6s',
};

export const SCORE_RANGES = {
  knockout: { min: 80, color: 'sage',   badge: '🏆 Knockout!' },
  distance:  { min: 60, max: 79, color: 'orange', badge: '🔔 Goes the Distance' },
  training:  { max: 59, color: 'accent', badge: '📋 Need More Training' },
};

export const STATS = [
  { label: 'dos currículos são descartados por software antes de um recrutador ler (LinkedIn, 2024)', icon: 'BarChart2' as const, value: '75%' },
  { label: 'mais retornos quando as keywords do CV batem com a vaga', icon: 'TrendingUp' as const, value: '3×' },
  { label: 'é o avanço médio de score entre o primeiro upload e o CV revisado', icon: 'ArrowUpRight' as const, value: '+33pts' },
  { label: 'para análise completa: score, keywords faltando e deal breakers', icon: 'Zap' as const, value: '90s' },
];

export const FEATURES = [
  {
    title: 'Score por dimensão',
    description:
      'Quatro notas separadas: skills técnicas (35%), experiência (35%), must-haves obrigatórios (20%) e formação + idiomas. Você sabe onde perdeu ponto, não só quanto perdeu.',
    icon: 'BarChart2' as const,
  },
  {
    title: 'Lista de keywords item a item',
    description:
      'Cada keyword da vaga aparece marcada como presente, ausente ou parcial no seu CV — sem resumo, sem média. Você decide o que adicionar.',
    icon: 'Tag' as const,
  },
  {
    title: 'Compatibilidade de experiência',
    description:
      'O sistema compara tempo de carreira, senioridade declarada e tecnologias com o que a vaga exige. Sem suposições.',
    icon: 'Briefcase' as const,
  },
  {
    title: 'Deal breakers antes de enviar',
    description:
      'Se a vaga exige inglês avançado e seu CV não menciona, você é avisado antes de clicar em candidatar. Alguns critérios eliminam automaticamente — melhor saber agora.',
    icon: 'AlertTriangle' as const,
  },
  {
    title: 'Histórico por vaga',
    description:
      'Cada análise fica salva com score, data e status. Dá para ver a evolução do seu CV ao longo do tempo e comparar candidaturas.',
    icon: 'Clock' as const,
  },
  {
    title: 'Detecta CV desatualizado',
    description:
      'Se você atualizou o CV depois de uma análise, o sistema sinaliza as análises antigas como desatualizadas. Re-analisa com um clique.',
    icon: 'RefreshCw' as const,
  },
];

export const TESTIMONIALS = [
  {
    stars: '⭐⭐⭐⭐⭐',
    text: 'Estava me candidatando para vagas de dev backend e recebia silêncio total. O CV Striker mostrou que eu tinha 11 das 14 keywords — mas as 3 que faltavam eram as mais pesadas do filtro. Corrigi em uns 10 minutos. Na semana seguinte recebi dois retornos.',
    author: 'Rodrigo Nakamura',
    role: 'Desenvolvedor Backend · São Paulo, SP',
    avatar: 'https://i.pravatar.cc/150?img=11',
  },
  {
    stars: '⭐⭐⭐⭐',
    text: 'Diagnóstico preciso. Não sabia que meu score de experiência era 82 mas o de keywords era 54 — ficavam me eliminando por isso. Uma ressalva: para vagas de design e comunicação o sistema às vezes fica rígido demais, mas para TI e finanças é certeiro.',
    author: 'Camila Ferreira',
    role: 'Analista Financeira · Belo Horizonte, MG',
    avatar: 'https://i.pravatar.cc/150?img=5',
  },
  {
    stars: '⭐⭐⭐⭐⭐',
    text: 'Recém-formado, sem experiência formal. Tinha medo de desperdiçar candidaturas. Os deal breakers me disseram exatamente onde eu seria eliminado por requisito obrigatório. Foquei nas vagas onde tinha chance real. Três entrevistas em duas semanas.',
    author: 'Felipe Augusto Santos',
    role: 'Engenheiro Júnior · Curitiba, PR',
    avatar: 'https://i.pravatar.cc/150?img=12',
  },
  {
    stars: '⭐⭐⭐⭐⭐',
    text: 'Migrei de carreira de marketing para product management e não sabia como ajustar meu CV. O match de keywords me mostrou que eu usava termos de marketing quando a vaga queria termos de produto. Troquei tudo, mesma experiência, e consegui 4 entrevistas em uma semana.',
    author: 'Juliana Costa',
    role: 'Product Manager · Rio de Janeiro, RJ',
    avatar: 'https://i.pravatar.cc/150?img=9',
  },
  {
    stars: '⭐⭐⭐⭐⭐',
    text: 'Usei para três vagas diferentes na mesma empresa. O score pulou de 61 para 89 depois que segui as sugestões de keywords. A vaga que eu mais queria foi a que teve o maior salto. Contratado.',
    author: 'Lucas Mendes',
    role: 'DevOps Engineer · Porto Alegre, RS',
    avatar: 'https://i.pravatar.cc/150?img=14',
  },
  {
    stars: '⭐⭐⭐⭐⭐',
    text: 'Sou recrutadora e peguei o CV Striker para testar do outro lado. Se o candidato passou pelo analyzer, dá pra ver que o CV é estruturado e palavras-chave estão posicionadas corretamente. Nota 10 — economiza tempo dos dois lados.',
    author: 'Amanda Ribeiro',
    role: 'Tech Recruiter · Florianópolis, SC',
    avatar: 'https://i.pravatar.cc/150?img=20',
  },
];
