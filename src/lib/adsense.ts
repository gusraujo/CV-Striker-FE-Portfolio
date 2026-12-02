const rawAdsenseClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || '';

export const ADSENSE_CLIENT_ID = rawAdsenseClientId
  ? rawAdsenseClientId.startsWith('ca-pub-')
    ? rawAdsenseClientId
    : `ca-pub-${rawAdsenseClientId}`
  : '';

export const ADSENSE_PUBLISHER_ID = ADSENSE_CLIENT_ID.replace(/^ca-pub-/, '');

export const ADSENSE_ENABLED = ADSENSE_PUBLISHER_ID.length > 0;
