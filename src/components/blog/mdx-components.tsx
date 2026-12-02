import type { ReactNode } from 'react';

function slugifyHeading(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    return extractText((node as { props?: { children?: ReactNode } }).props?.children ?? '');
  }
  return '';
}

export const blogMdxComponents = {
  h2: ({ children }: { children: ReactNode }) => {
    const text = extractText(children);
    const id = slugifyHeading(text);

    return (
      <div className="mt-16 mb-6 scroll-mt-28" id={id}>
        <div className="mb-4 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" />
          <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-accent/80">Tópico</span>
        </div>
        <h2
          className="text-2xl sm:text-[2rem] font-bold leading-tight text-dark"
          style={{ fontFamily: 'var(--font-family-display)' }}
        >
          {children}
        </h2>
      </div>
    );
  },
  h3: ({ children }: { children: ReactNode }) => (
    <h3
      className="mt-10 mb-4 border-l-4 border-accent/30 pl-4 text-xl sm:text-2xl font-bold leading-tight text-dark"
      style={{ fontFamily: 'var(--font-family-display)' }}
    >
      {children}
    </h3>
  ),
  p: ({ children }: { children: ReactNode }) => (
    <p className="mb-6 text-[1.04rem] leading-8 text-dark/78">{children}</p>
  ),
  ul: ({ children }: { children: ReactNode }) => (
    <ul className="mb-7 space-y-3 rounded-3xl border border-border bg-surface px-6 py-5 text-dark/78 shadow-sm">
      {children}
    </ul>
  ),
  ol: ({ children }: { children: ReactNode }) => (
    <ol className="mb-7 space-y-4 rounded-3xl border border-border bg-surface px-6 py-5 text-dark/78 shadow-sm">
      {children}
    </ol>
  ),
  li: ({ children }: { children: ReactNode }) => (
    <li className="ml-5 pl-1 leading-7 marker:text-accent marker:font-bold">{children}</li>
  ),
  a: ({ children, href }: { children: ReactNode; href?: string }) => (
    <a
      href={href}
      className="font-semibold text-accent underline decoration-accent/30 underline-offset-4 transition-colors hover:text-accent-hover hover:decoration-accent"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }: { children: ReactNode }) => (
    <blockquote className="my-8 rounded-[2rem] border border-accent/15 bg-accent/8 px-6 py-6 text-dark shadow-sm">
      <div className="mb-3 text-[11px] font-bold uppercase tracking-[0.24em] text-accent/80">Em resumo</div>
      <div className="text-[1.05rem] leading-8 text-dark/82">{children}</div>
    </blockquote>
  ),
  strong: ({ children }: { children: ReactNode }) => (
    <strong className="font-semibold text-dark">{children}</strong>
  ),
  hr: () => (
    <div className="my-10 flex items-center gap-3" aria-hidden>
      <span className="h-px flex-1 bg-border" />
      <span className="h-2 w-2 rounded-full bg-accent/35" />
      <span className="h-px flex-1 bg-border" />
    </div>
  ),
};
