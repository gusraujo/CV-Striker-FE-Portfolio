'use client';

import { useEffect } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';

interface TurnstileWidgetProps {
  onSuccess: (token: string) => void;
  onExpire?: () => void;
  onError?: () => void;
  resetKey?: number;
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

// Sem site key configurada → modo dev: resolve automaticamente sem renderizar o widget
const IS_DEV_BYPASS = !SITE_KEY;

export function TurnstileWidget({ onSuccess, onExpire, onError, resetKey }: TurnstileWidgetProps) {
  useEffect(() => {
    if (IS_DEV_BYPASS) {
      onSuccess('dev-bypass');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  if (IS_DEV_BYPASS) return null;

  return (
    <Turnstile
      key={resetKey}
      siteKey={SITE_KEY}
      onSuccess={onSuccess}
      onExpire={onExpire}
      onError={onError}
      options={{ theme: 'light', language: 'pt-BR' }}
    />
  );
}
