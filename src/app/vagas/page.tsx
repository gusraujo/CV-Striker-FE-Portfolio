import { sitePath } from '@/lib/site-url';
import type { Metadata } from 'next';
import { VagasPageClient } from './VagasPageClient';
import type { JobSearchResult } from '@/lib/types';

const CANONICAL_URL = sitePath('/vagas');

export const metadata: Metadata = {
  title: 'Vagas de Emprego | CV Striker',
  description:
    'Busque vagas por cargo, seniority e regime de trabalho no Brasil. Analise sua compatibilidade ATS com cada vaga em 90 segundos — gratuitamente.',
  alternates: { canonical: CANONICAL_URL },
  openGraph: {
    title: 'Vagas de Emprego | CV Striker',
    description:
      'Encontre vagas compatíveis com seu perfil e descubra se seu currículo passa no filtro ATS. LinkedIn, Gupy, Vagas.com e mais.',
    type: 'website',
    url: CANONICAL_URL,
    images: [
      {
        url: sitePath('/og-vagas.png'),
        width: 1200,
        height: 630,
        alt: 'CV Striker — Vagas de Emprego',
      },
    ],
  },
};

// Vagas estáticas para JSON-LD e conteúdo inicial visível para crawlers
const INITIAL_JOBS: JobSearchResult[] = [
  {
    title: 'Desenvolvedor(a) Full Stack Pleno',
    company: 'Nubank',
    location: 'São Paulo, SP (Híbrido)',
    url: 'https://boards.greenhouse.io/nubank',
    source: 'LinkedIn',
    postedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    descriptionSnippet:
      'Buscamos desenvolvedor(a) Full Stack com React e Kotlin para integrar o time de engenharia. Participação em decisões arquiteturais e colaboração com produto e design.',
    employmentType: 'CLT',
    seniority: 'Pleno',
    isRemote: false,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'Engenheiro(a) de Software Backend Sênior',
    company: 'iFood',
    location: 'Campinas, SP (Remoto)',
    url: 'https://careers.ifood.com.br',
    source: 'Gupy',
    postedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    descriptionSnippet:
      'Engenheiro(a) sênior com experiência em Java/Spring Boot, Kafka e microsserviços para sistemas de alta escala que alimentam o Brasil.',
    employmentType: 'CLT',
    seniority: 'Sênior',
    isRemote: true,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'Analista de Dados Júnior',
    company: 'Magazine Luiza',
    location: 'São Paulo, SP (Presencial)',
    url: 'https://careers.magazineluiza.com.br',
    source: 'Vagas.com',
    postedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    descriptionSnippet:
      'Analista de dados júnior com SQL, Power BI e Python para geração de insights e dashboards estratégicos no time de marketplace.',
    employmentType: 'CLT',
    seniority: 'Júnior',
    isRemote: false,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'UX Designer Sênior',
    company: 'Itaú Unibanco',
    location: 'São Paulo, SP (Híbrido)',
    url: 'https://carreiras.itau.com.br',
    source: 'Gupy',
    postedAt: new Date(Date.now() - 6 * 86400000).toISOString(),
    descriptionSnippet:
      'Designer sênior com domínio de Figma, design system e pesquisa com usuário para produtos de banking digital com milhões de clientes.',
    employmentType: 'CLT',
    seniority: 'Sênior',
    isRemote: false,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'Product Manager — Fintech',
    company: 'PicPay',
    location: 'São Paulo, SP (Híbrido)',
    url: 'https://jobs.picpay.com',
    source: 'LinkedIn',
    postedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    descriptionSnippet:
      'PM com experiência em produto digital e pagamentos para liderar squads autônomas focadas em crescimento de usuários e novos produtos financeiros.',
    employmentType: 'CLT',
    seniority: 'Pleno',
    isRemote: false,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
  {
    title: 'Desenvolvedor(a) Frontend React',
    company: 'Cloudwalk',
    location: 'São Paulo, SP (Remoto)',
    url: 'https://cloudwalk.io/jobs',
    source: 'RemoteOK',
    postedAt: new Date(Date.now() - 0 * 86400000).toISOString(),
    descriptionSnippet:
      'Dev frontend com React, TypeScript e Tailwind para construir interfaces de pagamentos e produtos fintech usados por lojistas de todo o Brasil.',
    employmentType: 'CLT',
    seniority: 'Pleno',
    isRemote: true,
    matchScore: 0,
    matchReasons: [],
    matchGaps: [],
    scoringMode: 'demo',
  },
];

function buildJsonLd() {
  const jobPostings = INITIAL_JOBS.map((job) => ({
    '@type': 'JobPosting',
    title: job.title,
    hiringOrganization: { '@type': 'Organization', name: job.company },
    jobLocation: {
      '@type': 'Place',
      address: { '@type': 'PostalAddress', addressLocality: job.location, addressCountry: 'BR' },
    },
    employmentType: 'FULL_TIME',
    datePosted: job.postedAt,
    url: job.url,
    description: job.descriptionSnippet,
  }));

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Vagas de Emprego — CV Striker',
      url: CANONICAL_URL,
      numberOfItems: jobPostings.length,
      itemListElement: jobPostings.map((jp, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: jp,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      url: sitePath(),
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${CANONICAL_URL}?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

export default function VagasPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()) }}
      />
      <VagasPageClient initialJobs={INITIAL_JOBS} />
    </>
  );
}
