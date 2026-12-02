import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <p className="text-6xl font-bold text-dark/10 mb-4">404</p>
        <h1 className="text-2xl font-bold text-dark mb-2">Página não encontrada</h1>
        <p className="text-dark/50 mb-8">O endereço que você acessou não existe ou foi removido.</p>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-accent text-white font-semibold text-sm hover:bg-accent/90 transition-colors"
        >
          Voltar para o início
        </Link>
      </div>
    </div>
  );
}
