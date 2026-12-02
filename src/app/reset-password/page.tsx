'use client';

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { ApiError, authResetPassword } from '@/lib/api';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError('As senhas não conferem.');
      return;
    }

    if (!token) {
      setError('Link inválido. Solicite um novo link de redefinição.');
      return;
    }

    setLoading(true);

    try {
      await authResetPassword(token, password);
      setDone(true);
      setTimeout(() => router.push('/login'), 3000);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Token inválido ou expirado. Solicite um novo link de redefinição.'
      );
    } finally {
      setLoading(false);
    }
  };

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
          <p className="text-sm text-muted">Nova senha</p>
        </div>

        <Card hoverable={false}>
          {done ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 bg-sage/15 rounded-full flex items-center justify-center mx-auto">
                <svg className="w-6 h-6 text-sage" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="font-bold text-dark text-lg">Senha redefinida!</h2>
              <p className="text-sm text-muted">Redirecionando para o login...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h2 className="font-bold text-dark text-lg mb-1">Criar nova senha</h2>
                <p className="text-sm text-muted mb-4">Escolha uma senha com no mínimo 8 caracteres.</p>
              </div>

              <div>
                <label className="block font-semibold text-dark mb-1.5 text-sm">Nova senha</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  required
                  minLength={8}
                />
              </div>
              <div>
                <label className="block font-semibold text-dark mb-1.5 text-sm">Confirmar senha</label>
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 text-danger text-sm font-semibold"
                >
                  {error}
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={!password || !confirm || loading}
                isLoading={loading}
              >
                Redefinir senha
              </Button>
            </form>
          )}
        </Card>

        <p className="text-center text-sm text-muted mt-6">
          <Link href="/login" className="hover:text-dark transition-colors">
            ← Voltar para o login
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg flex items-center justify-center">
          <p className="text-muted">Carregando...</p>
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
