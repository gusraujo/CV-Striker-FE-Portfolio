'use client';

import { useEffect } from 'react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <p className="text-6xl font-bold text-dark/10 mb-4">500</p>
        <h1 className="text-2xl font-bold text-dark mb-2">Algo deu errado</h1>
        <p className="text-dark/50 mb-8">Ocorreu um erro inesperado. Tente novamente ou entre em contato com o suporte.</p>
        <button
          onClick={reset}
          className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-accent text-white font-semibold text-sm hover:bg-accent/90 transition-colors"
        >
          Tentar novamente
        </button>
      </div>
    </div>
  );
}
