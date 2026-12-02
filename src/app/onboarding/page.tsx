'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import Image from 'next/image';
import { updateMyProfile, getMyProfile, ApiError } from '@/lib/api';

const inputCls =
  'w-full border border-border rounded-xl px-4 py-2.5 text-sm text-dark focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/20 transition-all placeholder:text-dark/30 bg-white';

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-dark mb-1.5">
        {label}
        {required && <span className="text-coral ml-0.5">*</span>}
      </label>
      {hint && <p className="text-xs text-dark/40 mb-2">{hint}</p>}
      {children}
    </div>
  );
}


function OnboardingForm() {
  const { refreshProfile, isReady, user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (isReady && !user) window.location.href = '/login';
  }, [isReady, user]);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [linkedin, setLinkedin] = useState('');

  useEffect(() => {
    const nameFromParam = searchParams.get('name');

    getMyProfile()
      .then((profile) => {
        setName(nameFromParam || profile.name || '');
        setPhone(profile.phone || '');
        setCity(profile.city || '');
        setState(profile.state || '');
        setLinkedin(profile.linkedin || '');
      })
      .catch(() => {
        if (nameFromParam) setName(nameFromParam);
      });
  }, [searchParams]);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const validateName = () => {
    if (!name.trim()) {
      setNameError('O nome é obrigatório.');
      return false;
    }
    setNameError(null);
    return true;
  };

  const handleSkip = () => {
    if (!validateName()) return;
    router.push('/onboarding/curriculo');
  };

  const handleSubmit = async () => {
    if (!validateName()) return;
    setSaving(true);
    setFormError(null);
    try {
      await updateMyProfile({ name: name.trim(), phone, city, state, linkedin, github: '' });
      await refreshProfile();
      router.push('/onboarding/curriculo');
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        await refreshProfile();
        router.push('/onboarding/curriculo');
        return;
      }
      setFormError('Não foi possível salvar o perfil. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">

        <div className="text-center mb-8">
          <Link href="/" className="inline-block mb-6">
            <Image
              src="/Logo.png"
              alt="CV Striker"
              width={400}
              height={128}
              className="h-24 sm:h-36 w-auto mx-auto"
              priority
            />
          </Link>
          <h2 className="text-xl sm:text-2xl font-bold text-dark mb-2">Bem-vindo ao CV Striker</h2>
          <p className="text-dark/50 text-sm">
            Quanto mais você preencher, mais precisas são as análises de compatibilidade.
          </p>
        </div>

        <Card hoverable={false}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 pb-6 border-b border-border">
            <Field label="Nome" required>
              <input
                value={name}
                onChange={(e) => { setName(e.target.value); if (e.target.value.trim()) setNameError(null); }}
                onBlur={validateName}
                placeholder="Seu nome completo"
                autoComplete="name"
                className={`${inputCls} ${nameError ? 'border-coral ring-2 ring-coral/20' : ''}`}
              />
              {nameError && <p className="mt-1 text-xs text-coral font-semibold">{nameError}</p>}
            </Field>
            <Field label="E-mail">
              <input
                value={user?.email ?? ''}
                readOnly
                className={`${inputCls} bg-light text-dark/50 cursor-default`}
              />
            </Field>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Telefone">
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className={inputCls}
                />
              </Field>
              <Field label="Cidade">
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="São Paulo"
                  className={inputCls}
                />
              </Field>
              <Field label="Estado">
                <input
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="SP"
                  className={inputCls}
                />
              </Field>
              <Field label="LinkedIn">
                <input
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  placeholder="linkedin.com/in/voce"
                  className={inputCls}
                />
              </Field>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="mt-4 bg-coral/10 border border-coral/30 rounded-xl px-4 py-3 text-coral text-sm font-semibold"
            >
              {formError}
            </div>
          )}

          <div className="mt-6 space-y-3">
            <Button
              variant="primary"
              size="lg"
              onClick={handleSubmit}
              isLoading={saving}
              disabled={saving}
              className="w-full"
            >
              Salvar e continuar
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={handleSkip}
              disabled={saving}
              className="w-full"
            >
              Pular por agora
            </Button>
          </div>
        </Card>

      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg flex items-center justify-center"><p className="text-dark/50">Carregando...</p></div>}>
      <OnboardingForm />
    </Suspense>
  );
}
