import type { Metadata } from 'next';
import Link from 'next/link';
import { sitePath, SITE_URL } from '@/lib/site-url';
import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';
import { Button } from '@/components/shared/Button';

export const metadata: Metadata = {
  title: 'Sobre',
  description:
    'Entenda a proposta do CV Striker: análise de currículo com IA focada no mercado brasileiro. Por que muitas candidaturas falham antes de chegar a um recrutador.',
  openGraph: {
    title: 'Sobre o CV Striker',
    url: sitePath('/sobre'),
    description: 'Entenda por que criamos uma ferramenta de análise ATS focada no mercado brasileiro.',
  },
  alternates: { canonical: sitePath('/sobre') },
};

const breadcrumbLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Sobre', item: sitePath('/sobre') },
  ],
};

const stats = [
  { value: '75%', label: 'dos currículos são eliminados por filtros automáticos antes de um recrutador ler uma linha', source: 'LinkedIn, 2023' },
  { value: '6 s', label: 'é o tempo médio que um recrutador humano gasta na triagem inicial de um currículo que passou pelo ATS', source: 'Ladders Eye-Tracking Study' },
  { value: '40+', label: 'pontos de melhoria no score ATS que usuários obtêm em média após a primeira rodada de ajustes', source: 'nossa base de usuários' },
];

const principles = [
  {
    title: 'Diagnóstico específico, não genérico',
    body: 'A análise é feita por vaga. O mesmo currículo pode ter score 82 em uma vaga e 54 em outra, porque o que importa são os requisitos daquela posição, não uma rubrica universal.',
  },
  {
    title: 'Mecanismo antes de promessa',
    body: 'Explicamos por que uma keyword está faltando, por que a seção de experiência está perdendo pontos e quais ajustes têm maior impacto no match, não apenas "otimize seu currículo".',
  },
  {
    title: 'Sem garantias que não podemos cumprir',
    body: 'O CV Striker não promete entrevista nem emprego. Nenhuma ferramenta pode. O que fazemos é reduzir a chance de uma candidatura sólida ser descartada por problema de formato ou terminologia.',
  },
  {
    title: 'Transparência nos dados',
    body: 'As estatísticas que usamos têm fonte citada. As limitações do produto estão documentadas. Se algo não funciona para o seu caso, preferimos dizer do que vender expectativa.',
  },
];

export default function SobrePage() {
  return (
    <main className="min-h-screen bg-bg">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <Navbar />

      <section className="px-4 pb-16 pt-28 sm:pt-36">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-3xl">
            <span className="inline-flex rounded-full border border-accent/15 bg-accent/8 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-accent">
              Sobre
            </span>
            <h1
              className="mt-5 text-4xl font-bold text-dark sm:text-5xl leading-tight"
              style={{ fontFamily: 'var(--font-family-display)' }}
            >
              Não é azar: muitas candidaturas morrem antes de chegar a um recrutador
            </h1>
            <p className="mt-5 text-lg leading-8 text-muted max-w-2xl">
              Sistemas ATS eliminam automaticamente currículos por incompatibilidade de
              formato, ausência de termos-chave ou estrutura inadequada, independente da
              experiência real do candidato. Criamos o CV Striker para tornar esse processo
              mais transparente e menos arbitrário.
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-3xl bg-dark px-8 py-10 sm:px-12 sm:py-14 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/40 mb-5">
              Nossa missão
            </p>
            <blockquote
              className="text-2xl sm:text-3xl font-bold leading-snug max-w-3xl"
              style={{ fontFamily: 'var(--font-family-display)' }}
            >
              &ldquo;Tornar cada candidatura mais justa, não prometendo uma vaga, mas garantindo
              que a experiência real do candidato chegue intacta ao recrutador.&rdquo;
            </blockquote>
            <p className="mt-6 text-base leading-7 text-white/60 max-w-2xl">
              A competência não deveria ser filtrada por terminologia incorreta ou
              diagramação incompatível com parser. O trabalho do CV Striker é eliminar esse
              ruído, não substituir o candidato, mas traduzir o que ele já tem para o
              formato que o sistema consegue ler.
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <h2
            className="text-2xl font-bold text-dark sm:text-3xl mb-2"
            style={{ fontFamily: 'var(--font-family-display)' }}
          >
            O problema tem escala
          </h2>
          <p className="text-muted mb-10 max-w-2xl">
            Os filtros automáticos não são um detalhe do processo seletivo, eles são a
            primeira e mais determinante etapa na maioria das empresas que usam ATS.
          </p>
          <div className="grid gap-6 sm:grid-cols-3">
            {stats.map((s) => (
              <div
                key={s.value}
                className="rounded-3xl border border-border bg-surface p-6 sm:p-8 flex flex-col gap-3"
              >
                <p
                  className="text-5xl font-bold text-accent"
                  style={{ fontFamily: 'var(--font-family-display)' }}
                >
                  {s.value}
                </p>
                <p className="text-sm leading-6 text-dark font-medium">{s.label}</p>
                <p className="text-xs text-muted mt-auto">Fonte: {s.source}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <h2
                className="text-2xl font-bold text-dark sm:text-3xl mb-5"
                style={{ fontFamily: 'var(--font-family-display)' }}
              >
                O que acreditamos
              </h2>
              <div className="space-y-5 text-muted leading-7">
                <p>
                  Boa parte da fricção na busca por emprego não está na falta de experiência,
                  está na tradução dessa experiência para o formato que a vaga e o ATS
                  conseguem entender.
                </p>
                <p>
                  Um desenvolvedor com 8 anos de prática pode perder para um candidato com
                  3, simplesmente porque usou &ldquo;React.js&rdquo; onde a vaga especificava &ldquo;ReactJS&rdquo; e
                  o parser não fez a correspondência. Isso não é triagem de mérito.
                </p>
                <p>
                  Por isso construímos análise por vaga: cruzamos o currículo com os
                  requisitos reais da posição, identificamos o que está aderente, o que está
                  ausente e o que está presente mas invisível para o sistema.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-border bg-surface p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-accent mb-2">Antes</p>
                <p className="text-sm text-muted leading-6">
                  Candidato aplica em 40 vagas sem feedback, sem saber o que está errado,
                  sem dados para ajustar a abordagem.
                </p>
              </div>
              <div className="rounded-2xl border border-accent/20 bg-accent/5 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-accent mb-2">Com CV Striker</p>
                <p className="text-sm text-dark leading-6">
                  Candidato vê exatamente quais keywords estão faltando, qual seção está
                  perdendo pontos e quais ajustes têm maior impacto no score para aquela vaga.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <h2
            className="text-2xl font-bold text-dark sm:text-3xl mb-2"
            style={{ fontFamily: 'var(--font-family-display)' }}
          >
            Como nos orientamos
          </h2>
          <p className="text-muted mb-10 max-w-2xl">
            Princípios que guiam as decisões de produto, do que colocamos no dashboard ao
            que deixamos de fora de propósito.
          </p>
          <div className="grid gap-6 sm:grid-cols-2">
            {principles.map((p, i) => (
              <div
                key={p.title}
                className="rounded-3xl border border-border bg-surface p-6 sm:p-8"
              >
                <div className="flex items-center gap-3 mb-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-xs font-bold text-accent">
                    {i + 1}
                  </span>
                  <h3 className="font-bold text-dark text-base">{p.title}</h3>
                </div>
                <p className="text-sm leading-7 text-muted">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-3xl">
            <h2
              className="text-2xl font-bold text-dark sm:text-3xl mb-5"
              style={{ fontFamily: 'var(--font-family-display)' }}
            >
              Por que construímos isso
            </h2>
            <div className="space-y-5 text-muted leading-7">
              <p>
                O CV Striker nasceu da observação de um padrão repetido: candidatos
                qualificados perdendo processos seletivos por razões que não tinham nada a ver
                com competência, como estrutura de arquivo incompatível, terminologia diferente da
                vaga e seções na ordem errada para o parser.
              </p>
              <p>
                As ferramentas disponíveis ou eram genéricas demais (dicas universais de
                currículo) ou caras demais para o candidato médio (consultoria individual).
                Faltava algo que fizesse análise real, por vaga, com feedback acionável e
                custo acessível.
              </p>
              <p>
                Construímos o CV Striker para preencher essa lacuna no mercado brasileiro,
                onde o uso de ATS é crescente mas a educação sobre como funcionam é quase
                inexistente para quem está do lado de fora do processo seletivo.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-3xl border border-accent/15 bg-accent/8 px-8 py-10 sm:px-12 sm:py-12">
            <div className="max-w-2xl">
              <h2
                className="text-2xl font-bold text-dark sm:text-3xl"
                style={{ fontFamily: 'var(--font-family-display)' }}
              >
                Quer testar com uma vaga real?
              </h2>
              <p className="mt-3 text-muted leading-7">
                Cadastre seu currículo, cole uma descrição completa e veja onde seu perfil
                está forte, onde perde pontos e que tipo de ajuste vale o esforço.
                As primeiras análises são grátis.
              </p>
            </div>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/login?tab=register">
                <Button>Começar grátis</Button>
              </Link>
              <Link href="/">
                <Button variant="secondary">Voltar para a home</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
