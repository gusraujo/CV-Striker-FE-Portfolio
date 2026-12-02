import Link from 'next/link';
import { SITE_URL, sitePath } from '@/lib/site-url';
import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';
import { Button } from '@/components/shared/Button';

interface InstitutionalPageProps {
  eyebrow: string;
  title: string;
  description: string;
  canonicalPath?: string;
  sections: Array<{
    title: string;
    body: string[];
  }>;
  ctaTitle?: string;
  ctaDescription?: string;
  ctaPrimaryHref?: string;
  ctaPrimaryLabel?: string;
  ctaSecondaryHref?: string;
  ctaSecondaryLabel?: string;
}

export function InstitutionalPage({
  eyebrow,
  title,
  description,
  canonicalPath,
  sections,
  ctaTitle = 'Quer ver como isso funciona na prática?',
  ctaDescription = 'Crie sua conta, cadastre seu currículo e compare com vagas reais em poucos minutos.',
  ctaPrimaryHref = '/login?tab=register',
  ctaPrimaryLabel = 'Começar grátis',
  ctaSecondaryHref = '/',
  ctaSecondaryLabel = 'Voltar para a home',
}: InstitutionalPageProps) {
  const breadcrumbLd = canonicalPath
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: title, item: sitePath(canonicalPath) },
        ],
      }
    : null;

  return (
    <main className="min-h-screen bg-bg">
      {breadcrumbLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
        />
      )}
      <Navbar />

      <section className="px-4 pb-20 pt-28 sm:pt-32">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-3xl">
            <span className="inline-flex rounded-full border border-accent/15 bg-accent/8 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-accent">
              {eyebrow}
            </span>
            <h1 className="mt-5 text-4xl font-bold text-dark sm:text-5xl" style={{ fontFamily: 'var(--font-family-display)' }}>
              {title}
            </h1>
            <p className="mt-4 text-lg leading-8 text-muted">
              {description}
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            {sections.map((section) => (
              <section key={section.title} className="rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-8">
                <h2 className="text-2xl font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                  {section.title}
                </h2>
                <div className="mt-4 space-y-4 text-sm leading-7 text-muted sm:text-base">
                  {section.body.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <section className="mt-12 rounded-3xl border border-accent/15 bg-accent/8 px-6 py-8 sm:px-8">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-bold text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>
                {ctaTitle}
              </h2>
              <p className="mt-3 text-sm leading-7 text-muted sm:text-base">
                {ctaDescription}
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link href={ctaPrimaryHref}>
                <Button>{ctaPrimaryLabel}</Button>
              </Link>
              <Link href={ctaSecondaryHref}>
                <Button variant="secondary">{ctaSecondaryLabel}</Button>
              </Link>
            </div>
          </section>
        </div>
      </section>

      <Footer />
    </main>
  );
}
