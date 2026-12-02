'use client';

import Link from 'next/link';
import Image from 'next/image';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-dark text-white py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 mb-8">
          {/* Brand */}
          <div className="flex flex-col items-center text-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center mb-3 relative bg-white overflow-hidden"
              style={{ width: 160, height: 160, borderRadius: '50%', boxShadow: "inset 0 4px 16px rgba(0,0,0,0.35), inset 0 2px 6px rgba(0,0,0,0.25)" }}
            >
              {/* Grid texture behind logo */}
              <div
                className="absolute inset-0 z-0"
                style={{
                  backgroundImage: `
                    linear-gradient(to right, #d1d5db 1px, transparent 1px),
                    linear-gradient(to bottom, #d1d5db 1px, transparent 1px)
                  `,
                  backgroundSize: "20px 20px",
                  WebkitMaskImage:
                    "radial-gradient(ellipse 80% 80% at 50% 50%, #000 30%, transparent 100%)",
                  maskImage:
                    "radial-gradient(ellipse 80% 80% at 50% 50%, #000 30%, transparent 100%)",
                }}
              />
              <Image
                src="/Logo.png"
                alt="CV Striker"
                width={400}
                height={128}
                className="relative z-10 h-20 sm:h-28 w-auto"
                style={{ filter: "drop-shadow(0 0 6px rgba(0,0,0,0.35))" }}
              />
            </Link>
            <p className="text-gray-400 text-sm">Seu currículo no ring, a vaga no corner.</p>
          </div>

          {/* Product */}
          <div>
            <h3 className="font-semibold mb-4">Produto</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><a href="#como-funciona" className="hover:text-white transition-colors">Como Funciona</a></li>
              <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="#demo" className="hover:text-white transition-colors">Demo</a></li>
              <li><a href="#depoimentos" className="hover:text-white transition-colors">Depoimentos</a></li>
              <li><a href="#faq" className="hover:text-white transition-colors">FAQ</a></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-semibold mb-4">
              <Link href="/empresa" className="hover:text-white transition-colors">Empresa</Link>
            </h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/sobre" className="hover:text-white transition-colors">Sobre</Link></li>
              <li><Link href="/contato" className="hover:text-white transition-colors">Contato</Link></li>
            </ul>
          </div>

          {/* Blog */}
          <div>
            <h3 className="font-semibold mb-4">
              <Link href="/blog" className="hover:text-white transition-colors">Blog</Link>
            </h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/blog/o-que-e-ats" className="hover:text-white transition-colors">O que é ATS?</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-semibold mb-4">Legal</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/privacidade" className="hover:text-white transition-colors">Privacidade & LGPD</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-700 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-gray-400">
            © {currentYear} CV Striker. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
