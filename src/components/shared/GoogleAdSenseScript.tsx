import Script from 'next/script';
import { ADSENSE_CLIENT_ID, ADSENSE_ENABLED } from '@/lib/adsense';

export function GoogleAdSenseScript() {
  if (!ADSENSE_ENABLED) return null;

  return (
    <Script
      id="google-adsense"
      async
      strategy="afterInteractive"
      crossOrigin="anonymous"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`}
    />
  );
}
