'use client';

import { useCallback, useEffect, useState } from 'react';
import { Icon } from '@/components/shared/Icon';
import {
  getSubscriptionUsage,
  purchaseProMonthlySubscription,
  createBillingPortal,
  type SubscriptionUsage,
} from '@/lib/api';

const PRO_FEATURES = [
  '30 melhorias de currículo com IA por mês',
  'LinkedIn com IA ilimitado',
  'Traduções de currículo para inglês e espanhol',
  'Até 5 variações por cargo, área, senioridade e idioma',
  'Ranking IA: escolha o melhor CV antes de analisar',
];

const FREE_FEATURES = [
  '1 Currículo Base + 1 variação ativa',
  '3 melhorias de currículo com IA por mês',
  'Análises de vaga ilimitadas',
  'Ranking ATS básico',
];

export default function SubscriptionPage() {
  const [usage, setUsage] = useState<SubscriptionUsage | null>(null);
  const [loadingUsage, setLoadingUsage] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSubscriptionUsage()
      .then(setUsage)
      .catch(() => setError('Não foi possível carregar seu plano agora.'))
      .finally(() => setLoadingUsage(false));
  }, []);

  const isPastDue = usage?.status === 'PAST_DUE';
  const hasSubscription = Boolean(
    usage?.tier === 'PRO' && !['CANCELED', 'UNPAID', 'INACTIVE', 'INCOMPLETE_EXPIRED'].includes(usage.status),
  );
  const variantLimitLabel = usage?.unlimited ? 'ilimitadas' : String(usage?.variantsLimit ?? 0);
  const periodEnd = usage?.currentPeriodEnd
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date(usage.currentPeriodEnd))
    : null;
  const improvementResetAt = usage?.resumeAiImprovementsResetAt
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date(usage.resumeAiImprovementsResetAt))
    : null;

  const handleSubscribe = useCallback(async () => {
    setCheckoutLoading(true);
    setError(null);
    try {
      const origin = window.location.origin;
      const session = await purchaseProMonthlySubscription(
        `${origin}/checkout/success`,
        `${origin}/checkout/cancel`,
      );
      if (!session?.url || !session.url.startsWith('https://checkout.stripe.com/')) {
        throw new Error('INVALID_CHECKOUT_URL');
      }
      window.location.assign(session.url);
    } catch (err) {
      setCheckoutLoading(false);
      setError(err instanceof Error ? err.message : 'Não foi possível iniciar a assinatura. Tente novamente.');
    }
  }, []);

  const handlePortal = useCallback(async () => {
    setPortalLoading(true);
    setError(null);
    try {
      const origin = window.location.origin;
      const url = await createBillingPortal(`${origin}/dashboard/subscription`);
      window.location.assign(url);
    } catch (err) {
      setPortalLoading(false);
      setError(err instanceof Error ? err.message : 'Não foi possível abrir o portal de gerenciamento.');
    }
  }, []);

  const ErrorBanner = error ? (
    <div className="rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm font-semibold text-danger flex items-center justify-between">
      {error}
      <button onClick={() => setError(null)} className="ml-4 text-danger/60 hover:text-danger">✕</button>
    </div>
  ) : null;

  if (!loadingUsage && hasSubscription) {
    return (
      <div className="space-y-8">
        {ErrorBanner}

        <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
          {/* Pro ativo */}
          <div
            className="rounded-3xl p-8 flex flex-col gap-6"
            style={{ background: 'var(--color-accent)' }}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex rounded-full bg-white/20 px-3 py-1 text-xs font-black uppercase tracking-widest text-white">
                Pro mensal
              </span>
              <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white">
                <Icon name="CheckCircle2" size={13} strokeWidth={2.5} />
                {isPastDue ? 'Pagamento pendente' : 'Ativo'}
              </span>
            </div>

            <div>
              <div className="flex items-end gap-1">
                <span className="text-5xl font-black text-white" style={{ fontFamily: 'var(--font-family-display)' }}>R$19,90</span>
                <span className="text-white/70 pb-1.5">/mês</span>
              </div>
              <p className="mt-2 text-white/80 text-sm leading-relaxed">
                {isPastDue
                  ? `Atualize sua forma de pagamento. Acesso ativo até ${usage?.graceUntil ? new Intl.DateTimeFormat('pt-BR').format(new Date(usage.graceUntil)) : 'o fim do período de tolerância'}.`
                  : usage?.cancelAtPeriodEnd
                    ? `Plano ativo até ${periodEnd ?? 'o fim do período atual'}. Cancele quando quiser.`
                    : 'A Biblioteca de CVs completa. Cancele quando quiser, sem fidelidade.'}
              </p>
            </div>

            <ul className="space-y-3 flex-1">
              {PRO_FEATURES.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-white">
                  <span className="mt-0.5 shrink-0 font-bold text-white/80">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-3">
              <button
                onClick={handlePortal}
                disabled={portalLoading}
                className="w-full rounded-2xl bg-white py-4 text-center font-black text-accent text-base transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {portalLoading ? 'Aguarde...' : 'Gerenciar assinatura'}
              </button>
              <p className="text-center text-xs text-white/60">
                Para cancelar: clique acima → portal Stripe → &quot;Cancelar plano&quot;. Acesso garantido até o fim do período pago.
              </p>
            </div>
          </div>

          {/* Uso atual */}
          <div className="rounded-3xl border border-border bg-surface p-8 flex flex-col gap-6">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-muted">Seu uso atual</p>
              <p className="mt-3 text-4xl font-black text-accent" style={{ fontFamily: 'var(--font-family-display)' }}>
                {usage?.variantsUsed ?? 0}
                <span className="text-xl font-bold text-muted"> / {variantLimitLabel}</span>
              </p>
              <p className="mt-1 text-sm text-muted">variações de CV criadas</p>
            </div>

            <div className="border-t border-border pt-5">
              <p className="text-3xl font-black text-sky-600" style={{ fontFamily: 'var(--font-family-display)' }}>
                {usage?.resumeAiImprovementsUsed ?? 0}
                <span className="text-lg font-bold text-muted"> / {usage?.resumeAiImprovementsLimit ?? 30}</span>
              </p>
              <p className="mt-1 text-sm text-muted">melhorias de currículo com IA neste mês</p>
              {improvementResetAt && (
                <p className="mt-2 text-xs font-semibold text-muted">Renova em {improvementResetAt}</p>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-surface-muted p-4 text-xs leading-relaxed text-muted">
              LinkedIn com IA e traduções ficam liberados no Pro sem consumir essa cota.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {ErrorBanner}

      {/* Hero */}
      <div className="text-center space-y-4 max-w-2xl mx-auto">
        <span className="inline-flex rounded-full border border-accent/20 bg-accent/10 px-4 py-1.5 text-xs font-black uppercase tracking-[0.18em] text-accent">
          Assine o Pro
        </span>
        <h1
          className="text-3xl sm:text-4xl font-black text-dark leading-tight"
          style={{ fontFamily: 'var(--font-family-display)' }}
        >
          Um CV certo pra cada vaga,<br className="hidden sm:block" /> por menos de R$0,70 por dia
        </h1>
        <p className="text-muted text-base leading-relaxed">
          Pare de mandar o mesmo currículo pra todo lugar. O PRO adapta seu CV e te mostra qual tem mais aderência antes de você se candidatar.
        </p>
      </div>

      {/* Plans */}
      <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-5">
        {/* PRO */}
        <div
          className="rounded-3xl p-8 flex flex-col gap-6"
          style={{ background: 'var(--color-accent)' }}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex rounded-full bg-white/20 px-3 py-1 text-xs font-black uppercase tracking-widest text-white">
              Pro mensal
            </span>
            <span className="text-xs font-bold text-white/70">✦ mais escolhido</span>
          </div>

          <div>
            <div className="flex items-end gap-1">
              <span className="text-5xl font-black text-white" style={{ fontFamily: 'var(--font-family-display)' }}>R$19,90</span>
              <span className="text-white/70 pb-1.5">/mês</span>
            </div>
            <p className="mt-2 text-white/80 text-sm leading-relaxed">
              A Biblioteca de CVs completa. Cancele quando quiser, sem fidelidade.
            </p>
          </div>

          <ul className="space-y-3 flex-1">
            {PRO_FEATURES.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-white">
                <span className="mt-0.5 shrink-0 font-bold text-white/80">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-3">
            <button
              onClick={handleSubscribe}
              disabled={checkoutLoading || loadingUsage || usage?.subscriptionsEnabled === false}
              className="w-full rounded-2xl bg-white py-4 text-center font-black text-accent text-base transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {checkoutLoading
                ? 'Aguarde...'
                : usage?.subscriptionsEnabled === false
                  ? 'Assinatura temporariamente indisponível'
                  : 'Assinar Pro — R$19,90/mês'}
            </button>
            <div className="flex items-center justify-center gap-4 text-xs text-white/60 font-medium">
              <span className="flex items-center gap-1"><span>✓</span> Sem contrato</span>
              <span className="flex items-center gap-1"><span>✓</span> Cancela quando quiser</span>
              <span className="flex items-center gap-1"><span>✓</span> Sem multa</span>
            </div>
          </div>
        </div>

        {/* GRATUITO */}
        <div className="rounded-3xl border border-border bg-surface p-8 flex flex-col gap-6">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-muted">Gratuito</p>
            <div className="mt-3 flex items-end gap-1.5">
              <span className="text-4xl font-black text-dark" style={{ fontFamily: 'var(--font-family-display)' }}>R$0</span>
              <span className="text-sm text-muted pb-1">pra sempre</span>
            </div>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              Mantenha seu Currículo Base e teste a plataforma.
            </p>
          </div>

          <ul className="space-y-3 flex-1">
            {FREE_FEATURES.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-dark/80">
                <Icon name="CheckCircle2" size={16} strokeWidth={2.1} className="mt-0.5 shrink-0 text-success" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-2xl border border-border bg-surface-muted px-4 py-3 text-sm font-semibold text-center text-muted">
            Plano atual
          </div>
        </div>
      </div>

      {/* Cancelamento transparente */}
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="font-black text-dark text-base mb-4">Como funciona o cancelamento</h2>
        <div className="grid gap-4 sm:grid-cols-3 text-sm">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 shrink-0 w-7 h-7 rounded-full bg-accent/10 flex items-center justify-center text-accent font-black text-xs">1</span>
            <div>
              <p className="font-bold text-dark">1 clique no portal</p>
              <p className="mt-0.5 text-muted leading-relaxed">Clique em &quot;Gerenciar assinatura&quot; e cancele direto no portal Stripe. Nenhum e-mail, nenhuma ligação.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 shrink-0 w-7 h-7 rounded-full bg-accent/10 flex items-center justify-center text-accent font-black text-xs">2</span>
            <div>
              <p className="font-bold text-dark">Acesso até o fim do período</p>
              <p className="mt-0.5 text-muted leading-relaxed">Após cancelar, você continua com Pro até o último dia do mês pago. Não há cobrança proporcional.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 shrink-0 w-7 h-7 rounded-full bg-accent/10 flex items-center justify-center text-accent font-black text-xs">3</span>
            <div>
              <p className="font-bold text-dark">Seus dados ficam salvos</p>
              <p className="mt-0.5 text-muted leading-relaxed">Seus currículos não somem. O Currículo Base e o histórico de análises permanecem na conta gratuita.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
