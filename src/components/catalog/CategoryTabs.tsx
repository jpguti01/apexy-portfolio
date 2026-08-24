'use client';

import Link from 'next/link';
import { LayoutGroup, motion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { springLayout } from '@/lib/motion/presets';
import { cn } from '@/lib/utils';

interface TabItem {
  label: string;
  href: string;
  disabled?: boolean;
  flag?: 'social';
}

const TABS: readonly TabItem[] = [
  { label: 'Início', href: '/catalogo' },
  { label: 'Seguindo', href: '/catalogo/seguindo', flag: 'social' },
  { label: 'Vídeos', href: '/catalogo/videos' },
  { label: 'Receitas', href: '/catalogo/receitas' },
  { label: 'Treinos', href: '/catalogo/treinos' },
];

interface Props {
  /** Flag `catalog_social_enabled` resolvido no server. Quando false, esconde a tab "Seguindo". */
  socialEnabled?: boolean;
}

export function CategoryTabs({ socialEnabled = false }: Props) {
  const pathname = usePathname();
  const visibleTabs = TABS.filter((tab) => tab.flag !== 'social' || socialEnabled);

  return (
    <LayoutGroup id="catalog-tabs">
      <nav className="material-bar flex gap-1 overflow-x-auto rounded-2xl p-1 scrollbar-hide">
        {visibleTabs.map((tab) => {
          const active = pathname === tab.href;
          const disabled = tab.disabled === true;
          return (
            <Link
              key={tab.href}
              href={disabled ? (pathname ?? '/catalogo') : tab.href}
              aria-disabled={disabled || undefined}
              className={cn(
                'relative min-h-9 whitespace-nowrap rounded-xl px-3.5 py-2 text-[13px] font-medium transition-colors',
                disabled
                  ? 'cursor-not-allowed text-text-muted/40'
                  : active
                    ? 'text-text-primary'
                    : 'text-text-muted hover:text-text-primary'
              )}
            >
              {active && (
                <motion.span
                  layoutId="catalog-tab-pill"
                  transition={springLayout}
                  className="absolute inset-0 rounded-xl bg-[var(--material-active)] shadow-[0_1px_0_rgba(255,255,255,0.08)_inset]"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
              {disabled && (
                <span className="relative z-10 ml-1 text-[9px] uppercase tracking-[0.08em] text-text-muted/50">
                  roadmap
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </LayoutGroup>
  );
}
