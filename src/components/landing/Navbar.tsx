'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/shared/Button';
import { useAuth } from '@/hooks/useAuth';

// ─── Inline SVG icons (sem dependência externa) ───────────────────────────────
function NavIcon({ name, size = 20 }: { name: string; size?: number }) {
  const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.65, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const icons: Record<string, React.ReactNode> = {
    scan:     <><path {...s} d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3"/><path {...s} d="M4 12h16"/></>,
    wand:     <><path {...s} d="M5 19L16 8M14 6l2-2 4 4-2 2"/><path {...s} d="M8 4l.6 1.6L10 6l-1.4.4L8 8l-.6-1.6L6 6l1.4-.4z"/></>,
    key:      <><circle {...s} cx="8" cy="8" r="4"/><path {...s} d="M11 11l8 8M16 16l2-2M18 18l2-2"/></>,
    gauge:    <><path {...s} d="M12 21a9 9 0 1 0-9-9"/><path {...s} d="M12 12l4-3"/></>,
    library:  <><path {...s} d="M4 19V7l8-4 8 4v12"/><path {...s} d="M4 19h16M12 3v16"/></>,
    history:  <><path {...s} d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4"/><path {...s} d="M12 8v4l3 2"/></>,
    diff:     <><rect {...s} x="2" y="4" width="9" height="16" rx="1.5"/><rect {...s} x="13" y="4" width="9" height="16" rx="1.5"/><path {...s} d="M7 10v4M5 12h4"/><path {...s} d="M15 12h4"/></>,
    layout:   <><rect {...s} x="3" y="3" width="18" height="18" rx="2"/><path {...s} d="M3 9h18M9 9v12"/></>,
    external:   <><path {...s} d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline {...s} points="15 3 21 3 21 9"/><line {...s} x1="10" y1="14" x2="21" y2="3"/></>,
    briefcase:  <><rect {...s} x="2" y="7" width="20" height="14" rx="2"/><path {...s} d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></>,
    chevron:    <path {...s} d="M6 9l6 6 6-6" />,
    chevronR: <path {...s} d="M9 6l6 6-6 6" />,
    menu:     <path {...s} d="M4 6h16M4 12h16M4 18h16" />,
    close:    <path {...s} d="M6 18L18 6M6 6l12 12" />,
  };
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{icons[name] ?? null}</svg>;
}

// ─── Mega-menu data ───────────────────────────────────────────────────────────
type MegaItem = { icon: string; name: string; desc: string; href: string };
type MegaMenu = {
  cols: MegaItem[][];
  list: { title: string; items: { name: string; href: string }[]; allLabel: string; allHref: string };
};

const PRODUTO_MENU: MegaMenu = {
  cols: [
    [
      { icon: 'scan',    name: 'Análise ATS',             desc: 'Veja como os filtros automáticos leem seu CV',         href: '/dashboard/analisar' },
      { icon: 'wand',    name: 'Reescrita com IA',         desc: 'Texto otimizado para cada vaga em segundos',           href: '/dashboard/analisar' },
      { icon: 'key',     name: 'Palavras-chave',           desc: 'O que falta para passar no filtro — por vaga',        href: '/dashboard/analisar' },
      { icon: 'gauge',   name: 'Score de compatibilidade', desc: 'Nota numérica por vaga — alta ou baixa, em segundos', href: '/dashboard/analisar' },
    ],
    [
      { icon: 'briefcase', name: 'Busca de Vagas',          desc: 'Vagas compatíveis com seu perfil — filtre por área, nível e modalidade', href: '/vagas' },
      { icon: 'library',   name: 'Biblioteca de Currículos', desc: 'Múltiplas versões por área, empresa e nível',          href: '/dashboard/curriculos' },
      { icon: 'history',   name: 'Histórico de análises',   desc: 'Todas as comparações ficam salvas e acessíveis',       href: '/dashboard/historico' },
      { icon: 'diff',      name: 'Antes e Depois',           desc: 'Compare o CV original com a versão otimizada',         href: '/dashboard/historico' },
    ],
  ],
  list: {
    title: 'Vagas por área',
    items: [
      { name: 'Tecnologia',        href: '/vagas' },
      { name: 'Design & Produto',  href: '/vagas' },
      { name: 'Marketing',         href: '/vagas' },
      { name: 'Dados & Analytics', href: '/vagas' },
      { name: 'Vendas & CS',       href: '/vagas' },
    ],
    allLabel: 'Explorar todas as vagas →',
    allHref: '/vagas',
  },
};

// ─── Links âncora com IntersectionObserver ────────────────────────────────────
const ANCHOR_LINKS = [
  { label: 'Como Funciona', hash: '#como-funciona', id: 'como-funciona' },
  { label: 'Demo',          hash: '#demo',           id: 'demo' },
  { label: 'Depoimentos',   hash: '#depoimentos',    id: 'depoimentos' },
];

// ─── MegaMenuPanel ────────────────────────────────────────────────────────────
function MegaMenuPanel({ menu, onClose }: { menu: MegaMenu; onClose: () => void }) {
  return (
    <div className="flex gap-1 p-4">
      {/* 2 colunas de cards de feature */}
      {menu.cols.map((col, ci) => (
        <div key={ci} className="flex flex-col flex-1 gap-0.5 min-w-0">
          {col.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-accent/5 transition-colors group"
              onClick={onClose}
            >
              <span className="w-8 h-8 rounded-lg bg-accent/8 flex items-center justify-center text-accent shrink-0 group-hover:bg-accent/15 transition-colors mt-0.5">
                <NavIcon name={item.icon} size={16} />
              </span>
              <span className="flex flex-col gap-0.5 min-w-0">
                <span className="text-sm font-semibold text-dark leading-snug">{item.name}</span>
                <span className="text-xs text-muted leading-snug">{item.desc}</span>
              </span>
            </Link>
          ))}
        </div>
      ))}

      {/* Divisor */}
      <div className="w-px bg-border mx-2 self-stretch shrink-0" />

      {/* Coluna lista */}
      <div className="w-44 shrink-0">
        <p className="text-[10.5px] font-bold uppercase tracking-wider text-muted/50 px-3 mb-2 mt-1">
          {menu.list.title}
        </p>
        <div className="flex flex-col gap-0.5">
          {menu.list.items.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium text-muted hover:text-dark hover:bg-surface-muted transition-colors"
              onClick={onClose}
            >
              {item.name}
              <NavIcon name="chevronR" size={13} />
            </Link>
          ))}
        </div>
        <Link
          href={menu.list.allHref}
          className="block mt-3 px-3 text-[12px] font-semibold text-accent hover:opacity-75 transition-opacity"
          onClick={onClose}
        >
          {menu.list.allLabel}
        </Link>
      </div>
    </div>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
export function Navbar({ minimal = false }: { minimal?: boolean }) {
  const [scrolled, setScrolled]             = useState(false);
  const [menuOpen, setMenuOpen]             = useState(false);
  const [activeId, setActiveId]             = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [openDropdown, setOpenDropdown]     = useState<string | null>(null);
  const [mobileProduct, setMobileProduct]   = useState(false);
  const closeTimer                          = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { user, isReady, logout }           = useAuth();
  const router                              = useRouter();
  const pathname                            = usePathname();
  const isHome                              = pathname === '/';

  const cancelClose = useCallback(() => {
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
  }, []);

  const openDd = useCallback((id: string) => {
    cancelClose();
    setOpenDropdown(id);
  }, [cancelClose]);

  const closeDd = useCallback(() => {
    closeTimer.current = setTimeout(() => setOpenDropdown(null), 120);
  }, []);

  /* ── scroll effects ── */
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 50);
      if (menuOpen) setMenuOpen(false);
      const doc = document.documentElement;
      setScrollProgress(y / (doc.scrollHeight - doc.clientHeight));
      if (y < 100) setActiveId(null);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [menuOpen]);

  /* ── active section via IntersectionObserver ── */
  useEffect(() => {
    const targets = ANCHOR_LINKS
      .map(l => document.getElementById(l.id))
      .filter(Boolean) as HTMLElement[];
    if (!targets.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter(e => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) setActiveId(visible[0].target.id);
      },
      { threshold: 0.08, rootMargin: '-80px 0px -20% 0px' },
    );
    targets.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  /* ── fechar mega-menu com Escape ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpenDropdown(null); setMenuOpen(false); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => () => cancelClose(), [cancelClose]);

  const closeMobileMenu = () => { setMenuOpen(false); setMobileProduct(false); };

  const isMenuActive = openDropdown !== null;

  return (
    <nav
      className={[
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled || menuOpen || isMenuActive
          ? 'bg-surface/95 backdrop-blur-xl border-b border-border shadow-sm'
          : 'bg-transparent',
      ].join(' ')}
    >
      {/* Scroll progress bar */}
      <div
        aria-hidden
        className="absolute bottom-0 left-0 h-[2px] transition-[width] duration-100 pointer-events-none"
        style={{
          width:   `${Math.min(1, Math.max(0, scrollProgress)) * 100}%`,
          opacity: scrolled ? 1 : 0,
          background: 'linear-gradient(90deg, var(--color-accent), #a78bfa)',
        }}
      />

      {/* ── Barra principal ── */}
      <div className="max-w-6xl mx-auto flex justify-between items-center gap-4 px-4 py-1.5">

        {/* Logo */}
        <Link
          href="/"
          className="flex items-center shrink-0 group -ml-[34px] sm:-ml-[42px]"
          aria-label="Início"
          onClick={isHome ? (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); } : undefined}
        >
          <Image
            src="/Logo.png"
            alt="CV Striker"
            width={400}
            height={128}
            priority
            draggable={false}
            className="h-20 sm:h-28 w-auto transition-transform duration-300 group-hover:scale-[1.03] will-change-transform"
            style={{ filter: 'drop-shadow(0 0 6px rgba(0,0,0,0.35))' }}
          />
        </Link>

        {/* Nav links — desktop */}
        {!minimal && (
          <div className="hidden md:flex gap-0.5 items-center flex-1 ml-2">

            {/* Produto — trigger do mega-menu */}
            <div
              className="relative"
              onMouseEnter={() => openDd('produto')}
              onMouseLeave={closeDd}
            >
              <button
                className={[
                  'flex items-center gap-1.5 font-semibold text-sm px-4 py-2.5 rounded-lg transition-all duration-200 whitespace-nowrap',
                  openDropdown === 'produto'
                    ? 'text-accent bg-accent/8'
                    : 'text-dark hover:text-dark hover:bg-surface-muted',
                ].join(' ')}
                aria-haspopup="true"
                aria-expanded={openDropdown === 'produto'}
              >
                Produtos
                <span
                  style={{
                    display: 'inline-flex',
                    transition: 'transform 0.2s ease',
                    transform: openDropdown === 'produto' ? 'rotate(180deg)' : 'rotate(0deg)',
                  }}
                >
                  <NavIcon name="chevron" size={13} />
                </span>
              </button>
              {/* Ponte invisível para não perder hover entre trigger e painel */}
              <div className="absolute top-full left-0 w-full h-3 pointer-events-auto" />
            </div>

            {/* Links âncora */}
            {ANCHOR_LINKS.map(({ label, hash, id }) => (
              <a
                key={id}
                href={isHome ? hash : `/${hash}`}
                className={[
                  'font-semibold text-sm px-4 py-2.5 rounded-lg transition-all duration-200 whitespace-nowrap',
                  activeId === id
                    ? 'text-accent bg-accent/8'
                    : 'text-muted hover:text-dark hover:bg-surface-muted',
                ].join(' ')}
              >
                {label}
              </a>
            ))}

            {/* Blog — link externo com ícone */}
            <Link
              href="/blog"
              className="flex items-center gap-1.5 font-semibold text-sm px-4 py-2.5 rounded-lg text-muted hover:text-dark hover:bg-surface-muted transition-all duration-200 whitespace-nowrap"
            >
              Blog
              <NavIcon name="external" size={12} />
            </Link>

            {/* Buscar Vagas — pill em destaque */}
            <Link
              href="/vagas"
              className="flex items-center gap-1.5 font-bold text-sm px-4 py-2 rounded-full hover:opacity-90 hover:-translate-y-px transition-all duration-200 shadow-sm whitespace-nowrap"
              style={{ background: 'linear-gradient(135deg, #6b4fff, #a855f7)', color: '#fff' }}
            >
              <NavIcon name="briefcase" size={13} />
              Buscar Vagas
            </Link>
          </div>
        )}

        {/* Auth actions — desktop */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {!isReady && (
            <div className="w-40 h-9 bg-surface-muted rounded-xl animate-pulse" aria-hidden />
          )}

          {isReady && minimal && (
            <Button variant="primary" size="md" onClick={() => router.push('/login?tab=register')}>
              Começar grátis
            </Button>
          )}

          {isReady && !minimal && user && (
            <>
              <Button variant="primary" size="md" onClick={() => router.push('/dashboard')}>
                Dashboard
              </Button>
              <button
                onClick={logout}
                className="text-sm text-muted hover:text-dark font-semibold transition-colors px-3 py-2 rounded-lg hover:bg-surface-muted"
              >
                Sair
              </button>
            </>
          )}

          {isReady && !minimal && !user && (
            <>
              <button
                onClick={() => router.push('/login')}
                className="text-sm font-semibold text-muted hover:text-dark transition-all duration-200 px-4 py-2 rounded-lg hover:bg-surface-muted"
              >
                Entrar
              </button>
              <Button
                variant="primary"
                size="md"
                onClick={() => router.push('/login?tab=register')}
              >
                Começar grátis
              </Button>
            </>
          )}
        </div>

        {/* Hamburger — mobile */}
        {!minimal && (
          <button
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-xl text-muted hover:text-dark hover:bg-surface-muted transition-colors"
            onClick={() => setMenuOpen(x => !x)}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            <NavIcon name={menuOpen ? 'close' : 'menu'} size={20} />
          </button>
        )}
      </div>

      {/* ── Mega-menu panel — desktop ── */}
      {!minimal && (
        <div
          className="absolute left-0 right-0 top-full z-40"
          style={{
            opacity:        openDropdown === 'produto' ? 1 : 0,
            transform:      openDropdown === 'produto' ? 'translateY(0)' : 'translateY(-8px)',
            transition:     'opacity 0.18s ease, transform 0.18s ease',
            pointerEvents:  openDropdown === 'produto' ? 'auto' : 'none',
          }}
          onMouseEnter={cancelClose}
          onMouseLeave={closeDd}
        >
          <div className="max-w-6xl mx-auto px-4 pt-1 pb-3">
            <div
              className="bg-surface/98 backdrop-blur-2xl border border-border rounded-2xl overflow-hidden"
              style={{ boxShadow: '0 16px 48px rgba(107,79,255,0.1), 0 4px 16px rgba(0,0,0,0.06)' }}
            >
              <MegaMenuPanel menu={PRODUTO_MENU} onClose={() => setOpenDropdown(null)} />
            </div>
          </div>
        </div>
      )}

      {/* ── Mobile menu ── */}
      {!minimal && (
        <div
          id="mobile-menu"
          className="md:hidden overflow-y-auto transition-[max-height,opacity] duration-300 ease-out"
          style={{
            maxHeight: menuOpen ? 'calc(100dvh - 100px)' : '0',
            opacity:   menuOpen ? 1 : 0,
          }}
        >
          <div className="px-4 pb-5 pt-1">
            <div className="flex flex-col gap-0.5 mb-4">

              {/* Produto — accordion */}
              <div>
                <button
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-dark hover:bg-surface-muted transition-colors"
                  onClick={() => setMobileProduct(x => !x)}
                  aria-expanded={mobileProduct}
                >
                  Produtos
                  <span
                    style={{
                      display: 'inline-flex',
                      transition: 'transform 0.2s ease',
                      transform: mobileProduct ? 'rotate(180deg)' : 'rotate(0deg)',
                    }}
                  >
                    <NavIcon name="chevron" size={16} />
                  </span>
                </button>
                <div
                  className="overflow-hidden transition-[max-height] duration-200"
                  style={{ maxHeight: mobileProduct ? '600px' : '0' }}
                >
                  <div className="px-1 pb-2 pt-0.5 flex flex-col gap-0.5">
                    {[...PRODUTO_MENU.cols[0], ...PRODUTO_MENU.cols[1]].map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-muted hover:text-dark hover:bg-surface-muted transition-colors"
                        onClick={closeMobileMenu}
                      >
                        <span className="w-7 h-7 rounded-lg bg-accent/8 flex items-center justify-center text-accent shrink-0">
                          <NavIcon name={item.icon} size={14} />
                        </span>
                        {item.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              {/* Links âncora */}
              {ANCHOR_LINKS.map(({ label, hash, id }) => (
                <a
                  key={id}
                  href={isHome ? hash : `/${hash}`}
                  className={[
                    'font-medium text-sm px-3 py-2.5 rounded-xl transition-colors',
                    activeId === id
                      ? 'text-accent bg-accent/10 font-semibold'
                      : 'text-muted hover:text-dark hover:bg-surface-muted',
                  ].join(' ')}
                  onClick={closeMobileMenu}
                >
                  {label}
                </a>
              ))}

              {/* Blog */}
              <Link
                href="/blog"
                className="flex items-center gap-2 font-medium text-sm px-3 py-2.5 rounded-xl text-muted hover:text-dark hover:bg-surface-muted transition-colors"
                onClick={closeMobileMenu}
              >
                Blog
                <NavIcon name="external" size={13} />
              </Link>

              {/* Buscar Vagas — destaque mobile */}
              <Link
                href="/vagas"
                className="flex items-center gap-2 font-bold text-sm px-4 py-3 rounded-xl mt-1"
                style={{ background: 'linear-gradient(135deg, #6b4fff, #a855f7)', color: '#fff' }}
                onClick={closeMobileMenu}
              >
                <NavIcon name="briefcase" size={15} />
                Buscar Vagas
              </Link>
            </div>

            {/* Auth buttons mobile */}
            <div className="border-t border-border pt-4 flex flex-col gap-2">
              {isReady && user && (
                <>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => { router.push('/dashboard'); closeMobileMenu(); }}
                  >
                    Dashboard
                  </Button>
                  <button
                    onClick={() => { logout(); closeMobileMenu(); }}
                    className="text-sm text-muted hover:text-dark font-medium transition-colors py-2 text-center"
                  >
                    Sair
                  </button>
                </>
              )}
              {isReady && !user && (
                <>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => { router.push('/login?tab=register'); closeMobileMenu(); }}
                  >
                    Começar grátis
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => { router.push('/login'); closeMobileMenu(); }}
                  >
                    Entrar
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
