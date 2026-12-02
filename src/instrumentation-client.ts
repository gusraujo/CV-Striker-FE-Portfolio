import posthog from 'posthog-js';

const COOKIE_KEY = 'cookie_consent_v1';

function getPostHogToken() {
  return process.env.NEXT_PUBLIC_POSTHOG_TOKEN ?? process.env.NEXT_PUBLIC_POSTHOG_KEY;
}

function getApiHost() {
  return process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || '/ingest';
}

function getUiHost(apiHost: string) {
  if (apiHost.includes('eu.i.posthog.com')) {
    return 'https://eu.posthog.com';
  }

  return 'https://us.posthog.com';
}

function hasConsent() {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    return window.localStorage.getItem(COOKIE_KEY) === 'accepted';
  } catch {
    return false;
  }
}

const token = getPostHogToken();
const apiHost = getApiHost();

if (token) {
  posthog.init(token, {
    api_host: apiHost,
    ui_host: getUiHost(apiHost),
    defaults: '2026-01-30',
    person_profiles: 'identified_only',
    capture_pageleave: true,
    opt_out_capturing_by_default: !hasConsent(),
  });
}
