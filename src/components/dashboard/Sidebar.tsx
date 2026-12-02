'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { usePlan, PLAN_LABELS } from '@/hooks/usePlan';
import { Icon, IconName } from '@/components/shared/Icon';
import { useEffect, useRef, useState } from 'react';

interface SidebarItem {
  label: string;
  href: string;
  icon: IconName;
  comingSoon?: boolean;
  tutorialId?: string;
}

const userItems: SidebarItem[] = [
  { label: 'Início',             href: '/dashboard',             icon: 'House' },
  { label: 'Meu Perfil',         href: '/dashboard/meu-perfil',  icon: 'User' },
  { label: 'Meus Currículos',    href: '/dashboard/biblioteca',  icon: 'BookOpen',  tutorialId: 'nav-curriculos' },
  { label: 'Buscar Vagas',       href: '/dashboard/vagas',       icon: 'Briefcase' },
  { label: 'Analisar Vaga',      href: '/dashboard/analisar',    icon: 'Search',    tutorialId: 'nav-analisar' },
  { label: 'Histórico de vagas', href: '/dashboard/historico',   icon: 'History',   tutorialId: 'nav-historico' },
  { label: 'Otimizar Linkedin',  href: '/dashboard/linkedin',    icon: 'Linkedin' },
  { label: 'Meu Plano',          href: '/dashboard/subscription', icon: 'CreditCard' },
];

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export function Sidebar({ isOpen = true, onClose, theme = 'light', onToggleTheme }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { plan, usage } = usePlan();

  // Barra de uso mensal de melhorias IA (Free e Pro; Scale é ilimitado)
  const improvementsLimit = usage?.resumeAiImprovementsLimit ?? 0;
  const improvementsUsed = usage?.resumeAiImprovementsUsed ?? 0;
  const usagePct = improvementsLimit > 0 ? Math.min(100, (improvementsUsed / improvementsLimit) * 100) : 0;
  const usageColor = usagePct > 80 ? 'var(--color-danger, #e5484d)' : usagePct > 60 ? '#d9921a' : 'var(--color-success, #2fae66)';
  const showUsageBar = plan !== null && plan !== 'scale' && improvementsLimit > 0;

  const initials = user?.email?.charAt(0)?.toUpperCase() ?? '?';

  // Sliding pill
  const navRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const initializedRef = useRef(false);
  const [pill, setPill] = useState<{ top: number; height: number; animate: boolean } | null>(null);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);

  useEffect(() => {
    const activeIndex = userItems.findIndex((item) =>
      item.href === '/dashboard'
        ? pathname === '/dashboard'
        : pathname.startsWith(item.href)
    );
    const activeEl = itemRefs.current[activeIndex];
    const navEl = navRef.current;
    if (!activeEl || !navEl) return;

    const navRect = navEl.getBoundingClientRect();
    const itemRect = activeEl.getBoundingClientRect();

    setPill({
      top: itemRect.top - navRect.top + navEl.scrollTop,
      height: itemRect.height,
      animate: initializedRef.current,
    });
    initializedRef.current = true;
  }, [pathname]);

  return (
    <>
      {onClose && (
        <div
          className={`md:hidden fixed inset-0 bg-black/45 z-30 transition-opacity duration-300 ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          'w-64 bg-surface border-r border-border h-screen fixed left-0 top-0 z-40 overflow-y-auto flex flex-col',
          'shadow-[2px_0_10px_rgba(0,0,0,0.07)]',
          'transition-transform duration-300',
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        ].join(' ')}
      >
        <div className="px-4 pt-6 pb-5 flex justify-center">
          <Link href="/" className="flex items-center justify-center group rounded-2xl bg-white p-3 shadow-sm">
            <Image
              src="/Logo.png"
              alt="CV Striker"
              width={400}
              height={128}
              draggable={false}
              className="h-16 md:h-28 w-auto transition-transform duration-300 group-hover:scale-[1.03] will-change-transform"
              priority
            />
          </Link>
        </div>

        <div className="border-t border-border" />

        <nav ref={navRef} className="flex-1 relative px-3 py-3">
          {/* Sliding pill */}
          {pill && (
            <div
              className="absolute inset-x-3 rounded-xl bg-accent-subtle border border-accent/10 pointer-events-none"
              style={{
                top: pill.top,
                height: pill.height,
                transition: pill.animate
                  ? 'top 280ms cubic-bezier(0.4, 0, 0.2, 1), height 280ms cubic-bezier(0.4, 0, 0.2, 1)'
                  : 'none',
              }}
            />
          )}

          <div className="space-y-0.5">
            {userItems.map((item, index) => {
              if (item.comingSoon) {
                return (
                  <div
                    key={item.href}
                    ref={(el) => { itemRefs.current[index] = el as HTMLAnchorElement | null; }}
                    className="relative flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm opacity-40 cursor-not-allowed select-none"
                  >
                    <Icon name={item.icon} size={18} strokeWidth={2.1} className="shrink-0" />
                    <span>{item.label}</span>
                    <span className="text-xs font-semibold text-muted ml-auto">(em breve)</span>
                  </div>
                );
              }

              const isActive =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href);

              const isHovered = hoveredHref === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  ref={(el) => { itemRefs.current[index] = el; }}
                  draggable={false}
                  onClick={onClose}
                  onMouseEnter={() => !isActive && setHoveredHref(item.href)}
                  onMouseLeave={() => setHoveredHref(null)}
                  data-tutorial={item.tutorialId}
                  className={[
                    'relative flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm select-none',
                    isActive ? 'text-accent' : 'text-muted',
                  ].join(' ')}
                  style={{
                    transform: !isActive && isHovered ? 'translateX(3px)' : 'translateX(0)',
                    color: !isActive && isHovered ? 'var(--color-dark)' : undefined,
                    transition: 'transform 350ms cubic-bezier(0.22, 1, 0.36, 1), color 200ms ease',
                  }}
                >
                  <Icon name={item.icon} size={18} strokeWidth={2.1} className="shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {plan !== null && (
          <div className="mx-3 mb-3 animate-fade-up">
            {plan === 'free' ? (
              <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'rgba(107,79,255,0.30)', background: 'rgba(107,79,255,0.05)' }}>
                <div className="flex items-center gap-2.5 px-3 py-2.5">
                  <Icon name="Zap" size={16} strokeWidth={2.1} className="shrink-0 text-muted" />
                  <p className="text-sm font-semibold text-dark">
                    Plano Gratuito
                  </p>
                </div>
                {showUsageBar && (
                  <div className="px-3 pb-2.5">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-muted">Melhorias IA no mês</span>
                      <span className="text-[11px] font-bold" style={{ color: usageColor }}>
                        {improvementsUsed}/{improvementsLimit}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-border/60 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${usagePct}%`, background: usageColor }}
                      />
                    </div>
                  </div>
                )}
                <Link
                  href="/dashboard/subscription"
                  onClick={onClose}
                  className="flex items-center justify-center gap-1.5 w-full py-2.5 text-xs font-bold transition-opacity duration-200 hover:opacity-90 active:opacity-75"
                  style={{ background: 'linear-gradient(135deg, var(--color-accent), #a855f7)', color: '#ffffff' }}
                >
                  Assinar Pro — R$19,90/mês
                </Link>
              </div>
            ) : (
              <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'rgba(107,79,255,0.30)', background: 'rgba(107,79,255,0.06)' }}>
                <div className="flex items-center gap-2.5 px-3 py-2.5">
                  <Icon name="Star" size={16} strokeWidth={2.1} className="shrink-0 text-accent" />
                  <p className="text-sm font-semibold text-dark">
                    Plano {PLAN_LABELS[plan]} <span className="text-xs font-normal text-muted">ativo</span>
                  </p>
                </div>
                {showUsageBar && (
                  <div className="px-3 pb-2.5">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-muted">Melhorias IA no mês</span>
                      <span className="text-[11px] font-bold" style={{ color: usageColor }}>
                        {improvementsUsed}/{improvementsLimit}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-border/60 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${usagePct}%`, background: usageColor }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="border-t border-border px-3 py-3">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-pressed={theme === 'dark'}
              className="mb-3 flex w-full items-center justify-between rounded-2xl border border-border bg-surface-muted/70 px-3 py-2.5 text-left transition-colors hover:border-accent/35 hover:bg-hover"
            >
              <span className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface text-accent shadow-sm">
                  <Icon name={theme === 'dark' ? 'Moon' : 'Sun'} size={15} strokeWidth={2.2} />
                </span>
                <span className="text-sm font-bold text-dark">
                  {theme === 'dark' ? 'Tema escuro' : 'Tema claro'}
                </span>
              </span>
              <span
                className={`relative h-6 w-11 rounded-full border transition-colors duration-200 ${
                  theme === 'dark' ? 'border-accent bg-accent' : 'border-border bg-border/50'
                }`}
                aria-hidden="true"
              >
                <span
                  className={`absolute top-[3px] h-[18px] w-[18px] rounded-full shadow transition-transform duration-200 ${
                    theme === 'dark' ? 'translate-x-[22px] bg-white' : 'translate-x-[3px] bg-white'
                  }`}
                  style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.30)' }}
                />
              </span>
            </button>
          )}

          <div className="flex items-center gap-3 px-2">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'var(--color-accent)' }}
            >
              <span className="font-semibold text-xs text-white">{initials}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm text-dark truncate">{user?.email ?? '-'}</p>
              <p className="text-xs text-muted">
                {plan ? `Plano ${PLAN_LABELS[plan]}` : (user?.role?.toLowerCase() ?? '')}
              </p>
            </div>
            <button
              onClick={logout}
              title="Sair"
              className="shrink-0 flex items-center justify-center w-8 h-8 rounded-xl text-muted hover:text-dark hover:bg-hover transition-colors"
            >
              <Icon name="LogOut" size={16} strokeWidth={2} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
