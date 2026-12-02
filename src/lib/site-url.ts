const DEFAULT_SITE_URL = 'http://localhost:3000';

function normalizeSiteUrl(rawUrl?: string): string {
  const candidate = rawUrl?.trim().replace(/\/+$/, '');

  if (!candidate) {
    return DEFAULT_SITE_URL;
  }

  try {
    const url = new URL(candidate);

    return url.toString().replace(/\/+$/, '');
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_APP_URL);

export function sitePath(path = ''): string {
  if (!path || path === '/') {
    return SITE_URL;
  }

  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
