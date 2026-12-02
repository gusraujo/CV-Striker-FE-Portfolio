import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { getAllSlugs, getPost } from '@/lib/blog';
import { sitePath, SITE_URL } from '@/lib/site-url';
import { ReadingProgress } from '@/components/blog/ReadingProgress';
import { TableOfContents } from '@/components/blog/TableOfContents';
import { blogMdxComponents } from '@/components/blog/mdx-components';
import { Navbar } from '@/components/landing/Navbar';
import { ADSENSE_ENABLED } from '@/lib/adsense';

export async function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const post = getPost(slug);
    return {
      title: post.title,
      description: post.description,
      alternates: { canonical: sitePath(`/blog/${slug}`) },
      openGraph: {
        title: post.title,
        description: post.description,
        url: sitePath(`/blog/${slug}`),
        type: 'article',
        publishedTime: post.date,
        tags: post.tags,
      },
    };
  } catch {
    return {};
  }
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let post;
  try {
    post = getPost(slug);
  } catch {
    notFound();
  }

  const dateFormatted = new Date(post.date).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: { '@type': 'Organization', name: 'CV Striker', url: SITE_URL },
    publisher: { '@type': 'Organization', name: 'CV Striker', url: SITE_URL },
    mainEntityOfPage: { '@type': 'WebPage', '@id': sitePath(`/blog/${slug}`) },
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: sitePath('/blog') },
      { '@type': 'ListItem', position: 3, name: post.title, item: sitePath(`/blog/${slug}`) },
    ],
  };

  return (
    <main className="min-h-screen bg-bg">
      <ReadingProgress />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <Navbar minimal />

      <article className="px-4 pt-28 pb-20">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="min-w-0">
              <nav className="mb-8 flex items-center gap-2 text-xs text-muted">
                <Link href="/" className="transition-colors hover:text-dark">Home</Link>
                <span>/</span>
                <Link href="/blog" className="transition-colors hover:text-dark">Blog</Link>
                <span>/</span>
                <span className="max-w-[220px] truncate text-dark">{post.title}</span>
              </nav>

              <div className="rounded-[2rem] border border-border bg-surface px-6 py-8 shadow-sm sm:px-8 sm:py-10">
                <div className="mb-5 flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <span key={tag} className="inline-flex rounded-full border border-accent/15 bg-accent/8 px-2.5 py-0.5 text-xs font-bold uppercase tracking-[0.2em] text-accent">
                      {tag}
                    </span>
                  ))}
                </div>

                <h1 className="max-w-4xl text-4xl font-bold leading-tight text-dark sm:text-5xl" style={{ fontFamily: 'var(--font-family-display)' }}>
                  {post.title}
                </h1>

                <p className="mt-5 max-w-3xl text-lg leading-8 text-dark/72">
                  {post.description}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border pt-6 text-sm text-muted">
                  <time dateTime={post.date}>{dateFormatted}</time>
                  <span>·</span>
                  <span>{post.readingTime} min de leitura</span>
                  <span>·</span>
                  <span>Guia prático CV Striker</span>
                </div>
              </div>

              <div className="mt-8 rounded-[2rem] border border-accent/15 bg-accent/8 px-6 py-6 shadow-sm sm:px-7">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-accent/80">O que você vai encontrar</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {post.headings.map((heading, index) => (
                    <Link
                      key={heading.id}
                      href={`#${heading.id}`}
                      className="group flex items-start gap-3 rounded-2xl bg-white/75 px-4 py-3 text-sm text-dark/78 transition-colors hover:bg-white"
                    >
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">
                        {index + 1}
                      </span>
                      <span className="font-medium leading-6 group-hover:text-dark">{heading.text}</span>
                    </Link>
                  ))}
                </div>
              </div>

              <div data-blog-article className="mt-10">
                <div
                  className="mx-auto max-w-[72ch]"
                  style={{
                    fontKerning: 'normal',
                  }}
                >
                  <MDXRemote source={post.content} components={blogMdxComponents} />
                </div>
              </div>

              {ADSENSE_ENABLED ? (
                <div className="mt-10 rounded-[2rem] border border-dashed border-border bg-surface/75 px-6 py-5 text-center shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-accent/80">Publicidade</p>
                  <p className="mt-2 text-sm leading-7 text-muted">
                    Este espaço pode exibir anúncios do Google para financiar conteúdo e funcionalidades gratuitas do
                    CV Striker.
                  </p>
                </div>
              ) : null}

              <div className="mt-16 rounded-[2rem] border border-accent/15 bg-accent/8 px-6 py-8 shadow-sm sm:px-7">
                <h2 className="text-2xl font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                  Quer ver seu currículo na prática?
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
                  Crie sua conta, cole uma vaga real e veja exatamente onde seu currículo perde pontos: keywords faltando, deal breakers, estrutura fraca e score ATS estimado. Três análises grátis para começar.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/login?tab=register"
                    className="btn-primary inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold text-white transition-all hover:shadow-lg hover:-translate-y-0.5"
                  >
                    Analisar meu currículo grátis
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center justify-center rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-dark transition-colors hover:bg-surface-muted"
                  >
                    Ver planos
                  </Link>
                  <Link
                    href="/blog"
                    className="inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold text-muted transition-colors hover:text-dark"
                  >
                    Voltar para o blog
                  </Link>
                </div>
              </div>
            </div>

            <aside className="hidden lg:block">
              <div className="sticky top-28 space-y-5">
                <TableOfContents headings={post.headings} />

                <div className="rounded-3xl border border-border bg-surface px-5 py-5 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent/80">Leitura guiada</p>
                  <p className="mt-3 text-sm leading-7 text-muted">
                    Use o sumário para pular entre tópicos, volte aos blocos de checklist e termine no CTA final se quiser aplicar a vaga com menos ruído.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </article>
    </main>
  );
}
