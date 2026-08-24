'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';

const TABS = [
  {
    href: '/marketplace',
    labelKey: 'storefront',
    match: (p: string) => p === '/marketplace' || p.startsWith('/marketplace/pagina-publica') || p.startsWith('/marketplace/reviews'),
  },
  {
    href: '/marketplace/conteudo',
    labelKey: 'content',
    match: (p: string) => p.startsWith('/marketplace/conteudo') || p.startsWith('/marketplace/videos'),
  },
  {
    href: '/marketplace/leads',
    labelKey: 'performance',
    match: (p: string) => p.startsWith('/marketplace/leads') || p.startsWith('/marketplace/insights'),
  },
];

export function MarketplaceTabs() {
  const t = useTranslations('doctor.marketplace.tabs');
  const pathname = usePathname() ?? '/marketplace';
  return (
    <nav className="flex gap-1 rounded-full border border-[var(--color-border)] bg-[var(--material-control)] p-1" aria-label={t('aria')}>
      {TABS.map((tab) => {
        const active = tab.match(pathname);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`rounded-full px-4 py-2 text-sm transition-[background-color,color,transform] duration-200 ease-out ${
              active
                ? 'bg-brand-primary text-bg-app font-semibold shadow-[0_0_18px_rgb(var(--color-primary-rgb)/0.18)]'
                : 'text-text-muted hover:-translate-y-0.5 hover:text-text-primary'
            }`}
          >
            {t(tab.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}
