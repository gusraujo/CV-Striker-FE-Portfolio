import type { MetadataRoute } from 'next';
import { getAllPosts } from '@/lib/blog';
import { SITE_URL, sitePath } from '@/lib/site-url';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const posts = getAllPosts().map((post) => ({
    url: sitePath(`/blog/${post.slug}`),
    lastModified: new Date(post.date),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  return [
    { url: SITE_URL, lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
    { url: sitePath('/pricing'), lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: sitePath('/blog'), lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    ...posts,
    { url: sitePath('/vagas'), lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: sitePath('/sobre'), lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: sitePath('/empresa'), lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: sitePath('/contato'), lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: sitePath('/privacidade'), lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
