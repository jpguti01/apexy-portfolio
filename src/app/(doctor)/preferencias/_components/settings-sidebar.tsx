'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  User, Globe, Tag, DollarSign, Banknote, Sparkles,
  Bell, Palette, Plug, Code2, Lock, Download, LogOut,
} from 'lucide-react';
import { TierBadge } from '@/components/tiers/TierBadge';
import { useState } from 'react';
import { CriticalConfirmModal } from './critical-confirm-modal';
import { createClient } from '@/lib/supabase/client';

interface SidebarItem {
  href: string;
  key: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: 'em-breve' | 'tier';
}

interface SidebarGroup {
  key: string;
  items: SidebarItem[];
}

const GROUPS: SidebarGroup[] = [
  {
    key: 'profile',
    items: [
      { href: '/preferencias/perfil/identidade', key: 'identity', icon: User },
      { href: '/preferencias/perfil/marketplace', key: 'marketplace', icon: Globe },
      { href: '/preferencias/perfil/areas', key: 'areas', icon: Tag },
    ],
  },
  {
    key: 'business',
    items: [
      { href: '/preferencias/negocio/precos', key: 'prices', icon: DollarSign },
      { href: '/preferencias/negocio/recebimentos', key: 'payouts', icon: Banknote },
      { href: '/preferencias/negocio/plano', key: 'plan', icon: Sparkles, badge: 'tier' },
    ],
  },
  {
    key: 'platform',
    items: [
      { href: '/preferencias/plataforma/notificacoes', key: 'notifications', icon: Bell },
      { href: '/preferencias/plataforma/aparencia', key: 'appearance', icon: Palette },
      { href: '/preferencias/plataforma/integracoes', key: 'integrations', icon: Plug },
      { href: '/preferencias/plataforma/connect', key: 'connect', icon: Code2 },
    ],
  },
  {
    key: 'account',
    items: [
      { href: '/preferencias/conta/seguranca', key: 'security', icon: Lock },
      { href: '/preferencias/conta/privacidade', key: 'privacy', icon: Download },
    ],
  },
];

export function SettingsSidebar({ tier }: { tier: 'free' | 'pro' | 'master' }) {
  const t = useTranslations('doctor.settings.sidebar');
  const pathname = usePathname();
  const router = useRouter();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  async function doLogout() {
    setLogoutLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  }

  return (
    <>
      <aside className="hidden md:flex flex-col gap-5 w-[220px] shrink-0 sticky top-6 self-start">
        {GROUPS.map((group) => (
          <div key={group.key}>
            <p className="text-[10px] uppercase tracking-wider text-text-faint font-medium mb-1.5 px-2">
              {t(`groups.${group.key}`)}
            </p>
            <nav className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname?.startsWith(item.href + '/');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-input text-[13px] transition-colors ${
                      active
                        ? 'bg-[var(--material-active)] text-text-primary'
                        : 'text-text-muted hover:bg-[var(--material-control)] hover:text-text-primary'
                    }`}
                  >
                    <Icon size={14} className="shrink-0" />
                    <span className="flex-1 min-w-0 truncate">{t(`items.${item.key}`)}</span>
                    {item.badge === 'em-breve' && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[var(--material-control)] text-text-faint">
                        {t('badges.coming_soon')}
                      </span>
                    )}
                    {item.badge === 'tier' && (
                      <TierBadge tier={tier} size="sm" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}

        <div className="border-t border-[var(--color-hairline)] pt-3 px-2">
          <button
            onClick={() => setLogoutOpen(true)}
            className="flex items-center gap-2 px-2.5 py-2 rounded-input text-[13px] text-danger hover:bg-danger/5 w-full"
          >
            <LogOut size={14} /> {t('logout.confirm')}
          </button>
        </div>
      </aside>

      <div className="md:hidden mb-4">
        <label className="block">
          <span className="sr-only">{t('navigate_section')}</span>
          <select
            value={pathname ?? ''}
            onChange={(e) => router.push(e.target.value)}
            className="w-full rounded-input bg-surface border border-[var(--color-border)] px-3 py-2.5 text-sm text-text-primary"
          >
            {GROUPS.map((group) => (
              <optgroup key={group.key} label={t(`groups.${group.key}`)}>
                {group.items.map((item) => (
                  <option key={item.href} value={item.href}>
                    {t(`items.${item.key}`)}
                    {item.badge === 'em-breve' ? ` (${t('badges.coming_soon')})` : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>

      <CriticalConfirmModal
        open={logoutOpen}
        title={t('logout.title')}
        body={t('logout.body')}
        confirmLabel={t('logout.confirm')}
        cancelLabel={t('logout.cancel')}
        loading={logoutLoading}
        variant="danger"
        onConfirm={doLogout}
        onCancel={() => setLogoutOpen(false)}
      />
    </>
  );
}
