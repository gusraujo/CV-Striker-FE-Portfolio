import type { Metadata } from 'next';
import { getAllPosts } from '@/lib/blog';
import { sitePath, SITE_URL } from '@/lib/site-url';
import { PostCard } from '@/components/blog/PostCard';
import { Navbar } from '@/components/landing/Navbar';
import { ADSENSE_ENABLED } from '@/lib/adsense';

export const metadata: Metadata = {
  title: 'Blog | Currículo e ATS',
  description:
    'Guias práticos sobre análise ATS, palavras-chave no currículo e como passar nos filtros automáticos de seleção no mercado brasileiro.',
  alternates: { canonical: sitePath('/blog') },
  openGraph: {
    title: 'Blog CV Striker | Currículo e ATS',
    description: 'Guias práticos sobre análise ATS, palavras-chave e como passar nos filtros automáticos.',
    url: sitePath('/blog'),
  },
};

const breadcrumbLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Blog', item: sitePath('/blog') },
  ],
};

export default function BlogPage() {
  const posts = getAllPosts();
  const [featuredPost, ...otherPosts] = posts;

  return (
    <main className="min-h-screen bg-bg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <Navbar minimal />

      <section className="pt-36 pb-14">
        <div className="mx-auto max-w-6xl px-4">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)] lg:items-start">
            <div>
              <h1 className="max-w-3xl text-4xl font-bold leading-tight text-dark sm:text-5xl lg:text-6xl" style={{ fontFamily: 'var(--font-family-display)' }}>
                Leituras diretas para quem quer parar de aplicar no escuro
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">
                Conteúdo prático sobre ATS, palavras-chave, currículo e filtro automático. Sem motivação vazia: a ideia aqui é mostrar o que muda score, o que cria ruído e onde você perde pontos sem perceber.
              </p>

              <div className="mt-7 flex flex-wrap gap-2.5">
                {['ATS', 'Keywords', 'Currículo', 'Compatibilidade com vaga'].map((topic) => (
                  <span
                    key={topic}
                    className="inline-flex rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted shadow-sm"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-[2rem] border border-border bg-surface px-6 py-6 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-accent/80">Como usar este blog</p>
              <div className="mt-4 space-y-4 text-sm leading-7 text-dark/74">
                <p>
                  Comece pelo artigo em destaque se estiver tentando entender por que seu currículo some antes da entrevista.
                </p>
                <p>
                  Depois, avance por tema: estrutura, vocabulário da vaga, must-haves e leitura do ATS. A proposta é sair de cada texto com uma ação prática.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-20">
        <div className="mx-auto max-w-6xl px-4">
          {posts.length === 0 ? (
            <p className="py-16 text-center text-muted">Nenhum post publicado ainda.</p>
          ) : (
            <div className="space-y-12">
              {featuredPost && (
                <div>
                  <div className="mb-5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-accent/80">Artigo em destaque</p>
                    <h2 className="mt-2 text-2xl font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                      Comece pelo fundamento que mais elimina candidatos
                    </h2>
                  </div>
                  <PostCard post={featuredPost} variant="featured" />
                </div>
              )}

              {ADSENSE_ENABLED ? (
                <div className="rounded-[2rem] border border-dashed border-border bg-surface/75 px-6 py-5 text-center shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-accent/80">Publicidade</p>
                  <p className="mt-2 text-sm leading-7 text-muted">
                    Este espaço pode exibir anúncios do Google para financiar conteúdo e funcionalidades gratuitas do
                    CV Striker.
                  </p>
                </div>
              ) : null}

              {otherPosts.length > 0 ? (
                <div>
                  <div className="mb-5 flex items-center gap-4">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-accent/80">Mais leituras</span>
                    <div className="h-px flex-1 bg-border" />
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {otherPosts.map((post) => (
                      <PostCard key={post.slug} post={post} />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-[2rem] border border-dashed border-border bg-surface/70 px-7 py-9 text-center shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent/80">Em breve</p>
                  <h2 className="mt-3 text-2xl font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                    Novos guias estão a caminho
                  </h2>
                  <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-muted">
                    O primeiro artigo já está no ar. Os próximos vão aprofundar temas como palavras-chave no currículo, erros de formatação e como adaptar o CV para uma vaga sem cair em texto artificial.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
