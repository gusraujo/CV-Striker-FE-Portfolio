'use client';

import { useEffect } from 'react';
import posthog from 'posthog-js';
import { useAuthContext } from '@/context/auth';

export function PostHogIdentifier() {
  const { user, isReady } = useAuthContext();

  useEffect(() => {
    if (!isReady) return;
    if (user) {
      posthog.identify(user.id, { email: user.email, role: user.role });
    } else {
      posthog.reset();
    }
  }, [user, isReady]);

  return null;
}
