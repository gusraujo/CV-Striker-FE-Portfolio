'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

const COOKIE_KEY = 'cookie_consent_v1';

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem(COOKIE_KEY)) setVisible(true);
  }, []);

  const accept = () => {
    localStorage.setItem(COOKIE_KEY, 'accepted');
    posthog.opt_in_capturing();
    posthog.capture('$pageview', { $current_url: window.location.href });
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-dark px-4 py-4 text-white shadow-2xl">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
        <p className="text-center text-sm text-gray-300 sm:text-left">
          Usamos cookies essenciais, de medição e de publicidade quando habilitada para entender o uso e financiar
          áreas gratuitas da plataforma.{' '}
          <Link href="/privacidade" className="underline hover:text-white">
            Saiba mais
          </Link>
          .
        </p>
        <button
          onClick={accept}
          className="shrink-0 rounded-lg bg-white px-5 py-2 text-sm font-semibold text-dark transition-colors hover:bg-gray-100"
        >
          Entendi
        </button>
      </div>
    </div>
  );
}
