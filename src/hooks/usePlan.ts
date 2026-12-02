'use client';

import { useCallback, useEffect, useState } from 'react';
import { getSubscriptionUsage, type SubscriptionUsage } from '@/lib/api';

export type PlanType = 'free' | 'pro' | 'scale';

export const PLAN_LABELS: Record<PlanType, string> = {
  free: 'Gratuito',
  pro: 'Pro',
  scale: 'Scale',
};

function planFromUsage(tier: string, unlimited: boolean): PlanType {
  if (unlimited || tier === 'SCALE') return 'scale';
  if (tier === 'PRO') return 'pro';
  return 'free';
}

export function usePlan() {
  const [plan, setPlan] = useState<PlanType | null>(null);
  const [usage, setUsage] = useState<SubscriptionUsage | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getSubscriptionUsage();
      setPlan(planFromUsage(data.tier, data.unlimited));
      setUsage(data);
    } catch {
      setPlan('free');
      setUsage(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handler = () => void refresh();
    window.addEventListener('plan:refresh', handler);
    return () => window.removeEventListener('plan:refresh', handler);
  }, [refresh]);

  return { plan, usage, loading, refresh };
}
