/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? '';
const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';
const posthogRegion = posthogHost.includes('eu.i.posthog.com') ? 'eu' : 'us';
const posthogAssetHost = `https://${posthogRegion}-assets.i.posthog.com`;
const posthogApiHost = `https://${posthogRegion}.i.posthog.com`;
const posthogOrigin = (() => {
  try {
    return new URL(posthogHost).origin;
  } catch {
    return '';
  }
})();

// Extract origin from API URL (e.g. "http://localhost:8080/api" → "http://localhost:8080")
const apiOrigin = (() => {
  try {
    return new URL(apiUrl).origin;
  } catch {
    return '';
  }
})();

const connectSrc = [
  "'self'",
  'https://*.googleapis.com',
  'https://*.firebaseio.com',
  'https://*.cloudfunctions.net',
  'https://identitytoolkit.googleapis.com',
  'https://securetoken.googleapis.com',
  'https://api.stripe.com',
  'https://challenges.cloudflare.com',
  'https://pagead2.googlesyndication.com',
  'https://googleads.g.doubleclick.net',
  'https://ep1.adtrafficquality.google',
  posthogOrigin,
  apiOrigin,
].filter(Boolean).join(' ');

const nextConfig = {
  ...(process.env.VERCEL ? {} : { output: 'standalone' }),
  skipTrailingSlashRedirect: true,

  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'i.pravatar.cc' },
    ],
  },

  async redirects() {
    return [
      {
        source: '/dashboard/curriculos',
        destination: '/dashboard/biblioteca',
        permanent: false,
      },
    ];
  },

  async rewrites() {
    return [
      {
        source: '/ingest/static/:path*',
        destination: `${posthogAssetHost}/static/:path*`,
      },
      {
        source: '/ingest/array/:path*',
        destination: `${posthogAssetHost}/array/:path*`,
      },
      {
        source: '/ingest/:path*',
        destination: `${posthogApiHost}/:path*`,
      },
    ];
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'unsafe-none',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          // HSTS only in production — breaks local HTTP if applied everywhere
          ...(isProd ? [{
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          }] : []),
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              `script-src 'self' 'unsafe-inline' ${isProd ? '' : "'unsafe-eval'"} https://js.stripe.com https://*.firebaseapp.com https://apis.google.com https://accounts.google.com https://challenges.cloudflare.com https://pagead2.googlesyndication.com`.trim(),
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: blob: https:",
              `connect-src ${connectSrc}`,
              "frame-src 'self' https://js.stripe.com https://*.firebaseapp.com https://accounts.google.com https://challenges.cloudflare.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
