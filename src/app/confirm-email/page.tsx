'use client';

import { useEffect, useRef, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { useAuth } from '@/hooks/useAuth';
import { ApiError, authConfirmEmail } from '@/lib/api';

type State = 'loading' | 'success' | 'error';

function ConfirmEmailInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { login } = useAuth();
  const token = searchParams.get('token') ?? '';

  const [state, setState] = useState<State>('loading');
  const [message, setMessage] = useState<string>('Confirmando seu e-mail...');
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    if (!token) {
      setState('error');
      setMessage('Link inválido. Solicite um novo e-mail de confirmação.');
      return;
    }

    (async () => {
      try {
        const jwt = await authConfirmEmail(token);
        const loggedUser = await login(jwt);
        setState('success');
        setMessage('Conta ativada. Redirecionando...');
        setTimeout(() => {
          router.push(loggedUser?.hasProfile ? '/dashboard' : '/onboarding');
        }, 1500);
      } catch (err) {
        setState('error');
        setMessage(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível confirmar este link. Ele pode ter expirado ou já sido usado.'
        );
      }
    })();
  }, [token, login, router]);

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <Link href="/" className="inline-block mb-3">
            <Image
              src="/Logo.png"
              alt="CV Striker"
              width={400}
              height={128}
              className="h-16 sm:h-32 w-auto mx-auto"
              priority
            />
          </Link>
          <p className="text-sm text-muted">Confirmação de e-mail</p>
        </div>

        <Card hoverable={false}>
          <div className="text-center space-y-4 py-2">
            {state === 'loading' && (
              <>
                <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto">
                  <span className="spinner" />
                </div>
                <p className="text-sm text-muted">{message}</p>
              </>
            )}

            {state === 'success' && (
              <>
                <div className="w-12 h-12 bg-sage/15 rounded-full flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6 text-sage" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="font-bold text-dark text-lg">E-mail confirmado!</h2>
                <p className="text-sm text-muted">{message}</p>
              </>
            )}

            {state === 'error' && (
              <>
                <div className="w-12 h-12 bg-danger/15 rounded-full flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6 text-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
                <h2 className="font-bold text-dark text-lg">Link inválido</h2>
                <p className="text-sm text-muted">{message}</p>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  className="w-full"
                  onClick={() => router.push('/login?tab=register')}
                >
                  Voltar para o cadastro
                </Button>
              </>
            )}
          </div>
        </Card>

        <p className="text-center text-sm text-muted mt-6">
          <Link href="/login" className="hover:text-dark transition-colors">
            ← Ir para o login
          </Link>
        </p>
      </div>
    </div>
  );
}

export const dynamic = 'force-dynamic';

export default function ConfirmEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg flex items-center justify-center">
          <p className="text-muted">Carregando...</p>
        </div>
      }
    >
      <ConfirmEmailInner />
    </Suspense>
  );
}
