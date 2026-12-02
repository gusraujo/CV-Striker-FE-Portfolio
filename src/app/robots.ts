import type { MetadataRoute } from 'next';
import { sitePath } from '@/lib/site-url';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/dashboard/',
          '/onboarding/',
          '/checkout/',
          '/forgot-password/',
          '/reset-password/',
        ],
      },
    ],
    sitemap: sitePath('/sitemap.xml'),
  };
}
