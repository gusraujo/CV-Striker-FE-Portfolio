'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { getMyProfile, updateMyProfile, ApiError } from '@/lib/api';
import { UserProfile } from '@/lib/types';
import { useAuth } from '@/hooks/useAuth';
import { sanitizeProfileDraftForSave, validateProfileDraft } from '@/lib/cv-form-validation';

function FieldInput({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  readOnly = false,
  error,
  fieldPath,
}: {
  label: string;
  value: string | null | undefined;
  onChange?: (v: string) => void;
  type?: string;
  placeholder?: string;
  readOnly?: boolean;
  error?: string;
  fieldPath?: string;
}) {
  return (
    <div data-field-path={fieldPath}>
      <label className="block text-xs font-semibold text-dark/40 uppercase mb-1">{label}</label>
      <input
        type={type}
        value={value ?? ''}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        placeholder={placeholder}
        readOnly={readOnly}
        aria-invalid={error ? true : undefined}
        className={`w-full border rounded-xl px-3 py-2 text-sm text-dark focus:outline-none transition-colors ${
          readOnly
            ? 'bg-light text-dark/50 cursor-default'
            : error
              ? 'border-danger/40 bg-danger/5 focus:border-danger focus:ring-2 focus:ring-danger/15'
              : 'border-border focus:border-accent focus:ring-2 focus:ring-accent/20'
        }`}
      />
      {error ? <p className="mt-1.5 text-[11px] font-medium text-danger">{error}</p> : null}
    </div>
  );
}

export default function MeuPerfilPage() {
  const { user } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [draft, setDraft] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);

  const validationErrors = useMemo(() => validateProfileDraft(draft), [draft]);

  useEffect(() => {
    getMyProfile()
      .then((p) => {
        setProfile(p);
        setDraft(p);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          // Perfil ainda não existe — inicializa vazio para edição
          const empty: UserProfile = {
            id: '',
            userId: '',
            name: '',
            email: null,
            phone: '',
            city: '',
            state: '',
            linkedin: '',
            github: '',
            portfolio: '',
            createdAt: '',
            updatedAt: '',
          };
          setProfile(empty);
          setDraft(empty);
        } else {
          setError('Não foi possível carregar seu perfil. Tente novamente.');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const setField = (key: keyof UserProfile, value: string) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSaveSuccess(false);
    setSaveError(null);
  };

  const handleSave = async () => {
    if (!draft) return;
    setShowValidationErrors(true);
    const nextErrors = validateProfileDraft(draft);
    if (Object.keys(nextErrors).length > 0) {
      setSaveError('Revise os campos destacados antes de salvar.');
      focusFirstInvalidField(nextErrors);
      return;
    }
    const normalizedDraft = sanitizeProfileDraftForSave(draft);
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const { name, phone, city, state, linkedin, github, portfolio } = normalizedDraft;
      const email = normalizedDraft.email?.trim() || null;
      const updated = await updateMyProfile({ name, email, phone, city, state, linkedin, github, portfolio });
      setProfile(updated);
      setDraft(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch {
      setSaveError('Não foi possível salvar as alterações. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Carregando perfil..." />;
  if (error) return (
    <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-danger font-semibold">
      {error}
    </div>
  );
  if (!draft) return null;

  const getError = (fieldPath: string) => (showValidationErrors ? validationErrors[fieldPath] : undefined);

  return (
    <div className="space-y-8">

      <PageHeader
        title="Meu Perfil"
        subtitle="Dados exibidos nos seus currículos e análises"
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setDraft(profile);
                setSaveError(null);
                setSaveSuccess(false);
                setShowValidationErrors(false);
              }}
            >
              Descartar
            </Button>
            <Button variant="primary" size="md" onClick={handleSave} isLoading={saving}>
              Salvar alterações
            </Button>
          </>
        }
      />

      {/* Feedback */}
      {saveSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-green-700 text-sm font-semibold">
          Perfil salvo com sucesso.
        </div>
      )}
      {saveError && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 text-danger text-sm font-semibold">
          {saveError}
        </div>
      )}

      {/* Dados exibidos no currículo */}
      <Card hoverable={false}>
        <h3 className="font-bold text-lg text-dark mb-4" style={{ fontFamily: 'var(--font-family-display)' }}>Dados para o currículo</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldInput
            label="Nome *"
            value={draft.name}
            onChange={(v) => setField('name', v)}
            placeholder="Seu nome completo"
            error={getError('name')}
            fieldPath="name"
          />
          <FieldInput
            label="Email de contato"
            value={draft.email ?? ''}
            onChange={(v) => setField('email', v)}
            type="email"
            placeholder={user?.email ?? 'seu@email.com'}
            error={getError('email')}
            fieldPath="email"
          />
        </div>
        <p className="text-xs text-dark/30 mt-3">Nome é obrigatório. O email de contato aparece no currículo — deixe em branco para usar o email da sua conta ({user?.email}).</p>
      </Card>

      {/* Dados de contato */}
      <Card hoverable={false}>
        <h3 className="font-bold text-lg text-dark mb-4" style={{ fontFamily: 'var(--font-family-display)' }}>Contato</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldInput
            label="Telefone"
            value={draft.phone}
            onChange={(v) => setField('phone', v)}
            placeholder="+55 11 99999-9999"
            error={getError('phone')}
            fieldPath="phone"
          />
          <FieldInput
            label="Cidade"
            value={draft.city}
            onChange={(v) => setField('city', v)}
            placeholder="São Paulo"
            error={getError('city')}
            fieldPath="city"
          />
          <FieldInput
            label="Estado"
            value={draft.state}
            onChange={(v) => setField('state', v)}
            placeholder="SP"
            error={getError('state')}
            fieldPath="state"
          />
        </div>
      </Card>

      {/* Links profissionais */}
      <Card hoverable={false}>
        <h3 className="font-bold text-lg text-dark mb-4" style={{ fontFamily: 'var(--font-family-display)' }}>Links profissionais</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldInput
            label="LinkedIn"
            value={draft.linkedin}
            onChange={(v) => setField('linkedin', v)}
            placeholder="https://linkedin.com/in/..."
            error={getError('linkedin')}
            fieldPath="linkedin"
          />
          <FieldInput
            label="GitHub"
            value={draft.github}
            onChange={(v) => setField('github', v)}
            placeholder="https://github.com/..."
            error={getError('github')}
            fieldPath="github"
          />
          <FieldInput
            label="Portfolio"
            value={draft.portfolio}
            onChange={(v) => setField('portfolio', v)}
            placeholder="https://meusite.com"
            error={getError('portfolio')}
            fieldPath="portfolio"
          />
        </div>
      </Card>


    </div>
  );
}

function focusFirstInvalidField(errors: Record<string, string>) {
  if (typeof document === 'undefined') return;
  const firstPath = Object.keys(errors)[0];
  if (!firstPath) return;

  const container = document.querySelector<HTMLElement>(`[data-field-path="${firstPath}"]`);
  if (!container) return;

  container.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const focusable = container.querySelector<HTMLElement>('input, textarea, button, [tabindex]');
  focusable?.focus();
}
