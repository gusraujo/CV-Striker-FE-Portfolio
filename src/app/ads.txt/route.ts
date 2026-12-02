import { ADSENSE_ENABLED, ADSENSE_PUBLISHER_ID } from '@/lib/adsense';

export function GET() {
  const body = ADSENSE_ENABLED
    ? `google.com, pub-${ADSENSE_PUBLISHER_ID}, DIRECT, f08c47fec0942fa0\n`
    : '# Configure NEXT_PUBLIC_ADSENSE_CLIENT_ID para publicar seu ads.txt.\n';

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
