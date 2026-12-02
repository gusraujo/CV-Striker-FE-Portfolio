import Link from 'next/link';
import type { PostMeta } from '@/lib/blog';

export function PostCard({
  post,
  variant = 'default',
}: {
  post: PostMeta;
  variant?: 'default' | 'featured';
}) {
  const dateFormatted = new Date(post.date).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const isFeatured = variant === 'featured';

  return (
    <Link
      href={`/blog/${post.slug}`}
      className={[
        'group block overflow-hidden border transition-all duration-300',
        isFeatured
          ? 'rounded-[2rem] border-accent/15 bg-[linear-gradient(135deg,rgba(107,79,255,0.10),rgba(255,255,255,0.98))] px-7 py-7 shadow-[0_24px_54px_rgba(46,20,102,0.10)] hover:-translate-y-1 hover:border-accent/30 hover:shadow-[0_32px_74px_rgba(46,20,102,0.16)]'
          : 'rounded-2xl border-border bg-surface p-6 shadow-sm hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md',
      ].join(' ')}
    >
      <div className="mb-3 flex flex-wrap gap-2">
        {post.tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex rounded-full border border-accent/15 bg-accent/8 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent"
          >
            {tag}
          </span>
        ))}
      </div>

      <h2
        className={[
          'font-bold leading-snug text-dark transition-colors group-hover:text-accent',
          isFeatured ? 'mb-3 text-2xl sm:text-[2rem]' : 'mb-2 text-lg',
        ].join(' ')}
        style={{ fontFamily: 'var(--font-family-display)' }}
      >
        {post.title}
      </h2>

      <p className={isFeatured ? 'mb-6 max-w-2xl text-base leading-8 text-dark/74' : 'mb-4 text-sm leading-relaxed text-muted line-clamp-3'}>
        {post.description}
      </p>

      <div className={isFeatured ? 'flex flex-col gap-4 border-t border-white/60 pt-5 sm:flex-row sm:items-center sm:justify-between' : 'flex items-center gap-3 text-xs text-muted'}>
        <div className="flex items-center gap-3 text-xs text-muted">
          <time dateTime={post.date}>{dateFormatted}</time>
          <span>·</span>
          <span>{post.readingTime} min de leitura</span>
        </div>

        {isFeatured && (
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-accent">
            Ler artigo
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-base transition-transform duration-300 group-hover:translate-x-1"
              aria-hidden
            >
              →
            </span>
          </span>
        )}
      </div>
    </Link>
  );
}
