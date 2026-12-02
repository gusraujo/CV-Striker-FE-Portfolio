'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/shared/Icon';

interface DockItem {
  label: string;
  href: string;
  icon: React.ComponentProps<typeof Icon>['name'];
  exact?: boolean;
}

const DOCK_ITEMS: DockItem[] = [
  { label: 'Início',      href: '/dashboard',           icon: 'House',     exact: true },
  { label: 'Vagas',       href: '/dashboard/vagas',     icon: 'Briefcase' },
  { label: 'Analisar',    href: '/dashboard/analisar',  icon: 'Search' },
  { label: 'Currículos',  href: '/dashboard/curriculos', icon: 'FileText' },
  { label: 'Histórico',   href: '/dashboard/historico', icon: 'History' },
];

interface MobileDockProps {
  onMenuOpen: () => void;
}

export function MobileDock({ onMenuOpen }: MobileDockProps) {
  const pathname = usePathname();

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Navegação principal"
    >
      <ul className="flex items-stretch h-16">
        {DOCK_ITEMS.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 h-full w-full transition-colors ${
                  isActive
                    ? 'text-accent'
                    : 'text-muted hover:text-dark'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className={`relative flex items-center justify-center w-8 h-8 rounded-xl transition-colors ${
                  isActive ? 'bg-accent/10' : ''
                }`}>
                  <Icon name={item.icon} size={18} strokeWidth={isActive ? 2.5 : 2} />
                </span>
                <span className={`text-[10px] font-semibold leading-none ${isActive ? 'text-accent' : 'text-muted'}`}>
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}

        {/* Menu — abre sidebar com itens restantes */}
        <li className="flex-1">
          <button
            type="button"
            onClick={onMenuOpen}
            className="flex flex-col items-center justify-center gap-0.5 h-full w-full text-muted hover:text-dark transition-colors"
            aria-label="Abrir menu completo"
          >
            <span className="flex items-center justify-center w-8 h-8 rounded-xl">
              <Icon name="Menu" size={18} strokeWidth={2} />
            </span>
            <span className="text-[10px] font-semibold leading-none text-muted">Menu</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
