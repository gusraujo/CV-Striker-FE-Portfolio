'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getSubscriptionUsage } from '@/lib/api';

type Phase = 'confirming' | 'confirmed' | 'timeout';

const POLL_INTERVAL_MS = 2500;
const POLL_TIMEOUT_MS = 30_000;
const REDIRECT_DELAY_MS = 4_000;

export default function CheckoutSuccessPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('confirming');
  const [countdown, setCountdown] = useState(REDIRECT_DELAY_MS / 1000);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const stopPolling = () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };

    const startCountdown = () => {
      let remaining = REDIRECT_DELAY_MS / 1000;
      const countdownInterval = setInterval(() => {
        remaining -= 1;
        setCountdown(remaining);
        if (remaining <= 0) {
          clearInterval(countdownInterval);
          window.dispatchEvent(new CustomEvent('plan:refresh'));
          router.push('/dashboard/subscription');
        }
      }, 1000);
    };

    const poll = async () => {
      try {
        const data = await getSubscriptionUsage();
        if (data.unlimited || data.variantsLimit >= 4) {
          stopPolling();
          setPhase('confirmed');
          startCountdown();
        }
      } catch {
        // Keep polling while Stripe/webhook catches up.
      }
    };

    intervalRef.current = setInterval(poll, POLL_INTERVAL_MS);
    poll();

    timeoutRef.current = setTimeout(() => {
      stopPolling();
      setPhase('timeout');
      startCountdown();
    }, POLL_TIMEOUT_MS);

    return stopPolling;
  }, [router]);

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface rounded-2xl border border-border shadow-lg p-8 text-center space-y-5 animate-fade-up">
        {phase === 'confirming' && (
          <>
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto bg-accent/8">
              <span className="text-4xl animate-spin" style={{ display: 'inline-block' }}>↻</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-dark mb-2" style={{ fontFamily: 'var(--font-family-display)' }}>
                Ativando seu plano...
              </h1>
              <p className="text-muted text-sm leading-relaxed">
                Aguarde enquanto confirmamos seu pagamento com o Stripe.
              </p>
            </div>
            <div className="bg-accent/8 border border-accent/20 rounded-2xl px-4 py-3">
              <p className="text-sm text-dark/70">Isso pode levar alguns segundos.</p>
            </div>
          </>
        )}

        {phase === 'confirmed' && (
          <>
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto" style={{ background: 'rgba(34, 197, 94, 0.12)' }}>
              <span className="text-3xl font-black text-success" aria-hidden>PRO</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-dark mb-2" style={{ fontFamily: 'var(--font-family-display)' }}>
                Plano Pro ativo!
              </h1>
              <p className="text-muted text-sm leading-relaxed">
                Sua Biblioteca Pro foi liberada com Currículo Base e até 5 variações ativas.
              </p>
            </div>
            <div className="bg-success/8 border border-success/20 rounded-2xl px-4 py-3">
              <p className="text-sm text-dark/70">
                Redirecionando em <strong className="text-dark">{countdown}s</strong>...
              </p>
            </div>
          </>
        )}

        {phase === 'timeout' && (
          <>
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto bg-amber-50">
              <span className="text-4xl" aria-hidden>...</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-dark mb-2" style={{ fontFamily: 'var(--font-family-display)' }}>
                Pagamento em processamento
              </h1>
              <p className="text-muted text-sm leading-relaxed">
                Seu pagamento foi recebido. O plano ativa em instantes. Atualize a página se não aparecer.
              </p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
              <p className="text-sm text-amber-800">
                Redirecionando em <strong>{countdown}s</strong>...
              </p>
            </div>
          </>
        )}

        <Link
          href="/dashboard/subscription"
          className="btn-primary text-white text-sm font-semibold px-6 py-3 rounded-xl inline-block"
        >
          Ver meu plano
        </Link>
      </div>
    </div>
  );
}
