'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { TurnstileWidget } from '@/components/shared/TurnstileWidget';
import { ApiError, authForgotPassword } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileKey, setTurnstileKey] = useState(0);

  const resetCaptcha = () => {
    setTurnstileToken(null);
    setTurnstileKey((key) => key + 1);
  };

  const handleTurnstileError = () => {
    setError('Não foi possível validar o captcha agora. Recarregue a página e tente novamente.');
    resetCaptcha();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!turnstileToken) return;

    setError(null);
    setLoading(true);

    try {
      await authForgotPassword(email.trim(), turnstileToken);
      setSent(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível processar sua solicitação. Tente novamente.'
      );
      resetCaptcha();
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
          <p className="text-sm text-muted">Redefinição de senha</p>
        </div>

        <Card hoverable={false}>
          {sent ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 bg-sage/15 rounded-full flex items-center justify-center mx-auto">
                <svg className="w-6 h-6 text-sage" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="font-bold text-dark text-lg">Verifique seu e-mail</h2>
              <p className="text-sm text-muted">
                Se esse e-mail estiver cadastrado, você receberá um link para redefinir sua senha em breve.
                Verifique também a caixa de spam.
              </p>
              <Link href="/login" className="inline-block text-sm font-semibold text-primary hover:underline mt-2">
                Voltar para o login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h2 className="font-bold text-dark text-lg mb-1">Esqueceu sua senha?</h2>
                <p className="text-sm text-muted mb-4">
                  Informe seu e-mail e enviaremos um link para criar uma nova senha.
                </p>
                <label className="block font-semibold text-dark mb-1.5 text-sm">E-mail</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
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

              <TurnstileWidget
                resetKey={turnstileKey}
                onSuccess={setTurnstileToken}
                onExpire={() => setTurnstileToken(null)}
                onError={handleTurnstileError}
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={!email.trim() || !turnstileToken || loading}
                isLoading={loading}
              >
                Enviar link de redefinição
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
