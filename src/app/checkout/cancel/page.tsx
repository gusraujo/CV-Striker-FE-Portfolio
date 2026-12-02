'use client';

import Link from 'next/link';

export default function CheckoutCancelPage() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface rounded-2xl border border-border shadow-lg p-8 text-center space-y-5 animate-fade-up">
        {/* Icon */}
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center mx-auto"
          style={{ background: 'rgba(107, 79, 255, 0.08)' }}
        >
          <span className="text-4xl">↩</span>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-dark mb-2" style={{ fontFamily: 'var(--font-family-display)' }}>
            Checkout cancelado
          </h1>
          <p className="text-muted text-sm leading-relaxed">
            Nenhuma cobrança foi realizada. Você pode assinar a qualquer momento.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Link
            href="/dashboard/subscription"
            className="btn-primary text-white text-sm font-semibold px-6 py-3 rounded-xl inline-block"
          >
            Ver planos novamente
          </Link>
          <Link
            href="/dashboard"
            className="text-sm text-muted hover:text-dark transition-colors py-2"
          >
            Voltar ao dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
