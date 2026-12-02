'use client';

import { useState, useRef, useLayoutEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { GoogleAuthProvider, signInWithPopup } from '@firebase/auth';
import { auth } from '@/lib/firebase';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { TurnstileWidget } from '@/components/shared/TurnstileWidget';
import { useAuth } from '@/hooks/useAuth';
import { authLogin, authRegister, authGoogle, authResendConfirmation, ApiError } from '@/lib/api';

type Tab = 'login' | 'register';

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<Tab>(searchParams.get('tab') === 'register' ? 'register' : 'login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [name, setName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);

  const resetCaptcha = () => {
    setTurnstileToken(null);
    setTurnstileKey((key) => key + 1);
  };

  const handleTurnstileError = () => {
    setError('Não foi possível validar o captcha agora. Recarregue a página e tente novamente.');
    resetCaptcha();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!turnstileToken) return;

    setError(null);
    setLoading(true);

    try {
      const token = await authLogin(email.trim(), password, turnstileToken);
      const loggedUser = await login(token);

      router.push(loggedUser?.hasProfile ? '/dashboard' : '/onboarding');
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setUnconfirmedEmail(email.trim());
        setError('Confirme seu e-mail antes de entrar. Reenvie o link se não recebeu.');
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : 'E-mail ou senha inválidos. Verifique e tente novamente.'
        );
      }
      resetCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleResendFromLogin = async () => {
    if (!unconfirmedEmail || !turnstileToken) return;
    setResending(true);
    setResendNotice(null);
    try {
      await authResendConfirmation(unconfirmedEmail, turnstileToken);
      setResendNotice('E-mail de confirmação reenviado. Verifique sua caixa de entrada.');
    } catch (err) {
      setResendNotice(
        err instanceof ApiError ? err.message : 'Não foi possível reenviar agora. Tente novamente.'
      );
    } finally {
      setResending(false);
      resetCaptcha();
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!turnstileToken) return;

    setError(null);

    if (regPassword !== regPasswordConfirm) {
      setError('As senhas não conferem.');
      return;
    }

    setLoading(true);

    try {
      const result = await authRegister(name.trim(), regEmail.trim(), regPassword, turnstileToken);
      setRegisteredEmail(result.email);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError('Este e-mail já está cadastrado. Clique em "Entrar" para fazer login.');
        switchTab('login');
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível criar sua conta. Tente novamente.'
        );
      }
      resetCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    const provider = new GoogleAuthProvider();

    try {
      const result = await signInWithPopup(auth, provider);
      const idToken = await result.user.getIdToken(true);
      const token = await authGoogle(idToken);
      const loggedUser = await login(token);
      const googleName = result.user.displayName ?? '';
      router.push(
        loggedUser?.hasProfile ? '/dashboard' :
        `/onboarding?name=${encodeURIComponent(googleName)}`
      );
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      console.error('[Google Login] error code:', code, err);
      if (code === 'auth/popup-blocked') {
        setError('Seu browser bloqueou o popup do Google. Permita popups para este site e tente novamente.');
        setLoading(false);
        return;
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Login cancelado. Tente novamente.');
        setLoading(false);
        return;
      }
      setError(
        code === 'auth/network-request-failed'
          ? 'Sem conexão. Verifique sua internet e tente novamente.'
          : `Não foi possível entrar com Google. ${code ?? 'Erro desconhecido.'}`
      );
      setLoading(false);
    }
  };

  const [displayTab, setDisplayTab] = useState<Tab>(tab);
  const [isExiting, setIsExiting] = useState(false);
  const [contentKey, setContentKey] = useState(0);

  const handleResendFromPending = async () => {
    if (!registeredEmail || !turnstileToken) return;
    setResending(true);
    setResendNotice(null);
    try {
      await authResendConfirmation(registeredEmail, turnstileToken);
      setResendNotice('E-mail reenviado. Pode levar alguns segundos para chegar.');
    } catch (err) {
      setResendNotice(
        err instanceof ApiError ? err.message : 'Não foi possível reenviar agora. Tente novamente.'
      );
    } finally {
      setResending(false);
      resetCaptcha();
    }
  };

  const switchTab = (nextTab: Tab) => {
    if (nextTab === tab) return;

    setError(null);
    setUnconfirmedEmail(null);
    setResendNotice(null);
    resetCaptcha();
    setTab(nextTab);
    setIsExiting(true);

    setTimeout(() => {
      setDisplayTab(nextTab);
      setContentKey((key) => key + 1);
      setIsExiting(false);
    }, 160);
  };

  const formInnerRef = useRef<HTMLDivElement>(null);
  const [formHeight, setFormHeight] = useState(0);

  useLayoutEffect(() => {
    const el = formInnerRef.current;
    if (!el) return;

    setFormHeight(el.scrollHeight);

    const observer = new ResizeObserver(() => {
      setFormHeight(el.scrollHeight);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [displayTab]);

  if (registeredEmail) {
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
            <p className="text-sm text-muted">Confirme seu e-mail</p>
          </div>

          <Card hoverable={false}>
            <div className="space-y-5 text-center">
              <div className="w-14 h-14 bg-coral/15 rounded-full flex items-center justify-center mx-auto">
                <svg className="w-7 h-7 text-coral" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h2 className="font-bold text-dark text-lg mb-1">Enviamos um link para você</h2>
                <p className="text-sm text-muted">
                  Abra o e-mail enviado para <span className="font-semibold text-dark">{registeredEmail}</span> e clique no botão para ativar sua conta. O link expira em 24h.
                </p>
              </div>

              {resendNotice && (
                <div className="bg-sage/10 border border-sage/30 rounded-xl px-4 py-3 text-sage text-sm font-semibold">
                  {resendNotice}
                </div>
              )}

              <TurnstileWidget
                resetKey={turnstileKey}
                onSuccess={setTurnstileToken}
                onExpire={() => setTurnstileToken(null)}
                onError={handleTurnstileError}
              />

              <Button
                type="button"
                variant="secondary"
                size="md"
                className="w-full"
                onClick={handleResendFromPending}
                disabled={!turnstileToken || resending}
                isLoading={resending}
              >
                Reenviar e-mail de confirmação
              </Button>

              <p className="text-xs text-muted">
                Não recebeu? Confira a caixa de spam ou{' '}
                <button
                  type="button"
                  onClick={() => { setRegisteredEmail(null); setResendNotice(null); }}
                  className="underline hover:text-dark"
                >
                  tentar outro e-mail
                </button>
                .
              </p>
            </div>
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
          <p className="text-sm text-muted">Seu currículo acertou em cheio.</p>
        </div>

        <Card hoverable={false}>
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 border border-border rounded-xl py-2.5 mb-4 text-sm font-semibold text-dark hover:border-border-hover hover:bg-surface-muted active:scale-[0.97] transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continuar com Google
          </button>

          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted">ou</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <div role="tablist" aria-label="Modo de acesso" className="relative flex rounded-xl bg-surface-muted p-1 mb-5">
            <span
              aria-hidden
              className="absolute top-1 bottom-1 rounded-lg shadow-sm pointer-events-none"
              style={{
                background: '#2a1d6e',
                left: tab === 'login' ? '4px' : '50%',
                width: 'calc(50% - 4px)',
                transition: 'left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            />
            <button
              role="tab"
              aria-selected={tab === 'login'}
              onClick={() => switchTab('login')}
              className={`relative z-10 flex-1 py-2 rounded-lg text-sm font-semibold transition-colors duration-200 ${
                tab === 'login' ? 'text-white' : 'text-muted hover:text-dark'
              }`}
            >
              Entrar
            </button>
            <button
              role="tab"
              aria-selected={tab === 'register'}
              onClick={() => switchTab('register')}
              className={`relative z-10 flex-1 py-2 rounded-lg text-sm font-semibold transition-colors duration-200 ${
                tab === 'register' ? 'text-white' : 'text-muted hover:text-dark'
              }`}
            >
              Criar conta
            </button>
          </div>

          <div
            style={{
              height: formHeight || undefined,
              overflow: 'hidden',
              transition: 'height 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            <div
              ref={formInnerRef}
              style={{
                opacity: isExiting ? 0 : 1,
                transform: isExiting ? 'translateY(-6px)' : 'translateY(0)',
                transition: 'opacity 0.15s ease, transform 0.15s ease',
              }}
            >
              <div
                key={contentKey}
                style={{
                  animation: contentKey > 0 ? 'formEnter 0.28s cubic-bezier(0.16, 1, 0.3, 1) both' : 'none',
                }}
              >
                {displayTab === 'login' ? (
                  <form onSubmit={handleLogin} className="space-y-4" role="tabpanel">
                    <div>
                      <label className="block font-semibold text-dark mb-1.5 text-sm">E-mail</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="seu@email.com"
                        autoComplete="email"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-dark mb-1.5 text-sm">Senha</label>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="current-password"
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

                    {unconfirmedEmail && (
                      <div className="bg-orange/10 border border-orange/30 rounded-xl px-4 py-3 space-y-2">
                        <p className="text-sm text-dark">
                          Reenviar link de confirmação para <span className="font-semibold">{unconfirmedEmail}</span>?
                        </p>
                        {resendNotice && (
                          <p className="text-xs text-sage font-semibold">{resendNotice}</p>
                        )}
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={handleResendFromLogin}
                          disabled={!turnstileToken || resending}
                          isLoading={resending}
                        >
                          Reenviar confirmação
                        </Button>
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
                      disabled={!email.trim() || !password || !turnstileToken || loading}
                      isLoading={loading}
                    >
                      Entrar
                    </Button>

                    <div className="text-center">
                      <Link href="/forgot-password" className="text-xs text-muted hover:text-dark transition-colors">
                        Esqueci minha senha
                      </Link>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="space-y-4" role="tabpanel">
                    <div>
                      <label className="block font-semibold text-dark mb-1.5 text-sm">Nome completo</label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Seu nome"
                        autoComplete="name"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-dark mb-1.5 text-sm">E-mail</label>
                      <input
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="seu@email.com"
                        autoComplete="email"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-dark mb-1.5 text-sm">Senha</label>
                      <input
                        type="password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Mínimo 8 caracteres"
                        autoComplete="new-password"
                        required
                        minLength={8}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-dark mb-1.5 text-sm">Confirmar senha</label>
                      <input
                        type="password"
                        value={regPasswordConfirm}
                        onChange={(e) => setRegPasswordConfirm(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="new-password"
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
                      disabled={!name.trim() || !regEmail.trim() || !regPassword || !regPasswordConfirm || !turnstileToken || loading}
                      isLoading={loading}
                    >
                      Criar conta
                    </Button>

                    <p className="text-xs text-muted text-center">
                      Ao criar uma conta você concorda com nossos Termos de Uso e Política de Privacidade.
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </Card>

        <p className="text-center text-sm text-muted mt-6">
          <Link href="/" className="hover:text-dark transition-colors">
            ← Voltar para o início
          </Link>
        </p>
      </div>
    </div>
  );
}

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg flex items-center justify-center">
          <p className="text-muted">Carregando...</p>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
