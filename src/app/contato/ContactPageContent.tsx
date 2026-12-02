'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/landing/Navbar';
import { Button } from '@/components/shared/Button';
import { Footer } from '@/components/landing/Footer';
import { getSafeErrorMessage } from '@/lib/error-messages';

type Category = 'suporte' | 'comercial' | 'parceria' | 'imprensa' | 'carreira' | 'outro';
type Phase = 'idle' | 'loading' | 'success' | 'error';

const CATEGORIES: Array<{ id: Category; label: string; hint: string }> = [
  { id: 'suporte',   label: 'Suporte',   hint: 'Conta, login, assinatura ou bug' },
  { id: 'comercial', label: 'Comercial', hint: 'Uso em empresa ou consultoria' },
  { id: 'parceria',  label: 'Parceria',  hint: 'Integração ou co-marketing' },
  { id: 'imprensa',  label: 'Imprensa',  hint: 'Pauta ou material institucional' },
  { id: 'carreira',  label: 'Carreira',  hint: 'Interesse em trabalhar aqui' },
  { id: 'outro',     label: 'Outro',     hint: 'Qualquer outro assunto' },
];

const MSG_PLACEHOLDER: Record<Category, string> = {
  suporte:   'Descreva o que aconteceu, em qual tela e o que você esperava que acontecesse.',
  comercial: 'Conte o tamanho da operação, quantas candidaturas por mês e o que você está avaliando.',
  parceria:  'Explique o tipo de parceria, seu público e por que a colaboração faz sentido.',
  imprensa:  'Informe o tema da pauta, o prazo e o tipo de resposta esperado.',
  carreira:  'Apresente o que você construiu, em que contexto trabalhou e que tipo de problema gosta de resolver.',
  outro:     'Escreva com contexto suficiente para receber uma resposta útil.',
};

const CONTEXT_EXTRA: Partial<Record<Category, { label: string; placeholder: string }>> = {
  suporte:   { label: 'Email da conta',       placeholder: 'Se for diferente do email que você vai informar acima' },
  comercial: { label: 'Site ou empresa',       placeholder: 'ex: empresa.com.br ou nome da consultoria' },
  imprensa:  { label: 'Veículo ou plataforma', placeholder: 'ex: nome do portal, revista ou programa' },
};

export function ContactPageContent() {
  const [category, setCategory]       = useState<Category | null>(null);
  const [name, setName]               = useState('');
  const [email, setEmail]             = useState('');
  const [contextExtra, setContextExtra] = useState('');
  const [subject, setSubject]         = useState('');
  const [message, setMessage]         = useState('');
  const [phase, setPhase]             = useState<Phase>('idle');
  const [errorMsg, setErrorMsg]       = useState<string | null>(null);

  const contextField  = category ? CONTEXT_EXTRA[category] : null;
  const msgPlaceholder = category
    ? MSG_PLACEHOLDER[category]
    : 'Escreva com contexto suficiente para receber uma resposta útil.';

  const canSubmit =
    !!category &&
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    subject.trim().length > 0 &&
    message.trim().length > 0 &&
    phase === 'idle';

  const handleCategoryChange = (cat: Category) => {
    setCategory(cat);
    setContextExtra('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setPhase('loading');
    setErrorMsg(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, name, email, contextExtra, subject, message }),
      });

      if (!res.ok) throw new Error('Não conseguimos enviar sua mensagem agora.');

      setPhase('success');
    } catch (error) {
      setPhase('error');
      setErrorMsg(
        getSafeErrorMessage(error, 'Não conseguimos enviar sua mensagem. Tente diretamente em contato@example.com'),
      );
    }
  };

  return (
    <main className="min-h-screen bg-bg">
      <Navbar />

      <section className="px-4 pb-24 pt-28 sm:pt-32">
        <div className="mx-auto max-w-2xl">

          {/* Header */}
          <div className="mb-10">
            <span className="inline-flex rounded-full border border-accent/15 bg-accent/8 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-accent">
              Contato
            </span>
            <h1
              className="mt-5 text-4xl font-bold text-dark sm:text-5xl"
              style={{ fontFamily: 'var(--font-family-display)' }}
            >
              Fale com a gente
            </h1>
            <p className="mt-4 text-base leading-7 text-muted">
              Todos os assuntos passam por um único canal —{' '}
              <a
                href="mailto:contato@example.com"
                className="font-semibold text-dark transition-colors hover:text-accent"
              >
                contato@example.com
              </a>
              . O formulário organiza o contexto internamente para que possamos responder com mais precisão.
            </p>
          </div>

          {/* Success state */}
          {phase === 'success' && (
            <div className="rounded-3xl border border-accent/20 bg-accent/6 px-8 py-12 text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-accent/10">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-7 w-7 text-accent"
                  aria-hidden
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h2
                className="text-xl font-bold text-dark"
                style={{ fontFamily: 'var(--font-family-display)' }}
              >
                Mensagem enviada
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Recebemos o seu contato e respondemos em até 2 dias úteis no email que você informou.
              </p>
              <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                <Link href="/">
                  <Button variant="secondary" size="sm">Voltar para o início</Button>
                </Link>
                <Link href="/dashboard">
                  <Button size="sm">Ir para o dashboard</Button>
                </Link>
              </div>
            </div>
          )}

          {/* Form */}
          {phase !== 'success' && (
            <form onSubmit={handleSubmit} className="space-y-7" noValidate>

              {/* Category picker */}
              <fieldset>
                <legend className="mb-3 text-sm font-semibold text-dark">
                  Qual é o assunto?{' '}
                  <span className="font-normal text-muted">(obrigatório)</span>
                </legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CATEGORIES.map((cat) => {
                    const selected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategoryChange(cat.id)}
                        aria-pressed={selected}
                        className={[
                          'flex flex-col items-start rounded-2xl border px-4 py-3 text-left transition-all duration-150',
                          selected
                            ? 'border-accent/30 bg-accent/8 ring-1 ring-accent/20'
                            : 'border-border bg-surface hover:border-accent/20 hover:bg-accent/4',
                        ].join(' ')}
                      >
                        <span className={`text-sm font-semibold leading-tight ${selected ? 'text-accent' : 'text-dark'}`}>
                          {cat.label}
                        </span>
                        <span className="mt-0.5 text-xs leading-tight text-muted">{cat.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Nome + Email */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ct-name" className="mb-1.5 block text-sm font-semibold text-dark">
                    Nome <span className="text-accent" aria-hidden>*</span>
                  </label>
                  <input
                    id="ct-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Como você se chama"
                    required
                    autoComplete="name"
                  />
                </div>
                <div>
                  <label htmlFor="ct-email" className="mb-1.5 block text-sm font-semibold text-dark">
                    Email <span className="text-accent" aria-hidden>*</span>
                  </label>
                  <input
                    id="ct-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Para onde enviamos a resposta"
                    required
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* Context field (condicional por categoria) */}
              {contextField && (
                <div>
                  <label htmlFor="ct-ctx" className="mb-1.5 block text-sm font-semibold text-dark">
                    {contextField.label}
                    <span className="ml-1.5 text-xs font-normal text-muted">(opcional)</span>
                  </label>
                  <input
                    id="ct-ctx"
                    type="text"
                    value={contextExtra}
                    onChange={(e) => setContextExtra(e.target.value)}
                    placeholder={contextField.placeholder}
                  />
                </div>
              )}

              {/* Assunto */}
              <div>
                <label htmlFor="ct-subject" className="mb-1.5 block text-sm font-semibold text-dark">
                  Assunto <span className="text-accent" aria-hidden>*</span>
                </label>
                <input
                  id="ct-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Uma linha descrevendo o que você precisa"
                  required
                  maxLength={100}
                />
              </div>

              {/* Mensagem */}
              <div>
                <label htmlFor="ct-message" className="mb-1.5 block text-sm font-semibold text-dark">
                  Mensagem <span className="text-accent" aria-hidden>*</span>
                </label>
                <textarea
                  id="ct-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={msgPlaceholder}
                  rows={5}
                  required
                  maxLength={2000}
                  style={{ resize: 'vertical' }}
                />
                <p className="mt-1 text-right text-xs text-muted/60">{message.length}/2000</p>
              </div>

              {/* Error */}
              {phase === 'error' && errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm font-semibold text-danger"
                >
                  {errorMsg}
                </div>
              )}

              {/* Submit */}
              <div className="space-y-3">
                <Button
                  type="submit"
                  disabled={!canSubmit}
                  isLoading={phase === 'loading'}
                  className="w-full"
                  size="lg"
                >
                  Enviar mensagem
                </Button>
                <p className="text-center text-xs text-muted/70">
                  Respondemos em até 2 dias úteis. Prefere escrever diretamente?{' '}
                  <a href="mailto:contato@example.com" className="text-accent hover:underline">
                    contato@example.com
                  </a>
                </p>
              </div>

            </form>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
