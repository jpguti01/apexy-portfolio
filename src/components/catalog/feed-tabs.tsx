'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

export type FeedTab = 'para-voce' | 'profissionais' | 'comunidade';

const COOKIE_KEY = 'catalog_default_tab';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 ano

function persistDefaultTab(tab: FeedTab) {
  document.cookie = `${COOKIE_KEY}=${tab}; max-age=${COOKIE_MAX_AGE}; path=/; samesite=lax`;
}

interface Props {
  initial: FeedTab;
}

const TABS: { value: FeedTab; label: string }[] = [
  { value: 'para-voce', label: 'Para você' },
  { value: 'profissionais', label: 'Profissionais' },
  { value: 'comunidade', label: 'Comunidade' },
];

export function FeedTabs({ initial }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [active, setActive] = useState<FeedTab>(initial);

  // Sincroniza com URL query param ?aba=... se mudar externamente
  useEffect(() => {
    const fromUrl = (searchParams?.get('aba') ?? null) as FeedTab | null;
    if (fromUrl && fromUrl !== active && TABS.some((t) => t.value === fromUrl)) {
      setActive(fromUrl);
    }
  }, [searchParams, active]);

  const select = (tab: FeedTab) => {
    setActive(tab);
    persistDefaultTab(tab);
    const url = tab === 'para-voce' ? '/catalogo' : `/catalogo?aba=${tab}`;
    router.push(url);
  };

  return (
    <nav
      className="flex gap-1 px-4 py-2 border-b border-[var(--color-border)]"
      aria-label="Tipo de conteúdo"
    >
      {TABS.map((t) => {
        const isActive = active === t.value;
        return (
          <button
            key={t.value}
            type="button"
            onClick={() => select(t.value)}
            aria-pressed={isActive}
            className={`px-3 py-1.5 text-sm rounded-full transition-colors ${
              isActive
                ? 'bg-brand-primary-soft-15 text-brand-primary font-medium'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </nav>
  );
}
