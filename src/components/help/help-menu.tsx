'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AnimatePresence, motion } from 'framer-motion';
import {
  HelpCircle,
  Keyboard,
  LifeBuoy,
  MessageSquare,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { HelpMenuItem } from './help-menu-item';
import { PwaInstallButton } from './pwa-install-button';
import { ShortcutsCheatsheet } from './shortcuts-cheatsheet';
import { WhatsNewModal } from './whats-new-modal';
import { LocaleMenuButton } from '@/components/i18n/locale-menu-button';
import { useChangelogUnseen } from '@/hooks/use-changelog-unseen';
import { CHANGELOG_ENTRIES } from '@/lib/changelog/_generated';
import { buildWhatsAppUrl } from '@/lib/help/support';

type HelpMenuProps = {
  portal: 'patient' | 'doctor';
  userName?: string;
  variant?: 'sidebar-row' | 'icon-only';
};

const SECTION_LABEL =
  'px-4 pb-1 pt-2 text-[10px] uppercase tracking-[0.1em] text-text-muted';

export function HelpMenu({ portal, userName, variant = 'sidebar-row' }: HelpMenuProps) {
  const t = useTranslations('help');
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [cheatsheetOpen, setCheatsheetOpen] = useState(false);
  const [whatsnewOpen, setWhatsnewOpen] = useState(false);
  const [localeModalOpen, setLocaleModalOpen] = useState(false);
  const releaseVersions = useMemo(
    () => CHANGELOG_ENTRIES.map((entry) => `${entry.date}:${entry.slug}`),
    [],
  );
  const { unseen, unseenCount, markSeen } = useChangelogUnseen(releaseVersions);

  // Click outside fecha popover
  useEffect(() => {
    if (!popoverOpen) return;
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    }
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [popoverOpen]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current != null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  function clearCloseTimer() {
    if (closeTimerRef.current != null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function schedulePointerClose() {
    if (localeModalOpen) return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => setPopoverOpen(false), 120);
  }

  // Hotkey "?" — apenas doctor (paciente não tem cheatsheet em V1)
  useEffect(() => {
    if (portal !== 'doctor') return;
    function handler(e: KeyboardEvent) {
      if (e.key !== '?') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      // Quando target é window/document (sem foco em elemento), não há .closest etc.
      // Tratamos como "fora de input" e seguimos.
      if (target instanceof HTMLElement) {
        if (
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          target.closest('[role="textbox"]') !== null
        ) return;
      }
      e.preventDefault();
      setCheatsheetOpen(true);
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [portal]);

  function openWhatsNew() {
    setPopoverOpen(false);
    setWhatsnewOpen(true);
  }
  function openCheatsheet() {
    setPopoverOpen(false);
    setCheatsheetOpen(true);
  }
  async function restartTour() {
    setPopoverOpen(false);
    try {
      await fetch('/api/tutorial/complete', { method: 'DELETE' });
    } catch {
      // Sem reset, ?tour=1 já força a abertura
    }
    const target = portal === 'doctor' ? '/dashboard?tour=1' : '/hoje?tour=1';
    router.push(target);
  }

  const triggerClass =
    variant === 'icon-only'
      ? 'apple-quiet-button relative flex h-9 w-9 items-center justify-center text-text-muted'
      : 'nav-source-link relative w-full px-3 text-[13px] justify-start gap-2.5';
  const popoverClass =
    variant === 'sidebar-row'
      ? 'material-bar fixed left-1/2 top-1/2 z-[90] flex max-h-[82vh] w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-y-auto rounded-2xl shadow-2xl'
      : 'material-bar absolute z-50 mt-2 w-[280px] overflow-hidden rounded-2xl bottom-full mb-2 left-0';
  const popoverInitial = variant === 'sidebar-row'
    ? { opacity: 0 }
    : { opacity: 0, y: -4, scale: 0.98 };
  const popoverAnimate = variant === 'sidebar-row'
    ? { opacity: 1 }
    : { opacity: 1, y: 0, scale: 1 };
  const popoverExit = variant === 'sidebar-row'
    ? { opacity: 0 }
    : { opacity: 0, y: -4, scale: 0.98 };

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={clearCloseTimer}
      onMouseLeave={schedulePointerClose}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setPopoverOpen((o) => !o)}
        aria-label={t('items.help')}
        aria-haspopup="menu"
        aria-expanded={popoverOpen}
        className={triggerClass}
      >
        <HelpCircle size={variant === 'icon-only' ? 15 : 17} strokeWidth={1.8} />
        {variant === 'sidebar-row' && <span className="truncate">{t('items.help')}</span>}
        {unseen && (
          <span
            className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-black leading-none text-on-primary shadow-[0_0_18px_rgb(var(--color-primary-rgb)/0.5)]"
            aria-label={t('aria.unseen_updates_count', { count: unseenCount })}
          >
            {unseenCount > 9 ? '9+' : unseenCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {popoverOpen && variant === 'sidebar-row' && (
          <motion.button
            type="button"
            aria-label="Fechar menu"
            className="fixed inset-0 z-[80] cursor-default bg-black/45 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            onClick={() => setPopoverOpen(false)}
          />
        )}
        {popoverOpen && (
          <motion.div
            role="menu"
            aria-label={t('aria.menu')}
            initial={popoverInitial}
            animate={popoverAnimate}
            exit={popoverExit}
            transition={{ duration: 0.12 }}
            className={popoverClass}
          >
            <p className={SECTION_LABEL}>{t('sections.updates')}</p>
            <HelpMenuItem
              icon={Sparkles}
              label={t('items.whats_new')}
              showNewBadge={unseen}
              newCount={unseenCount}
              newBadgeLabel={t('aria.unseen_updates_count', { count: unseenCount })}
              onClick={openWhatsNew}
            />
            <PwaInstallButton />

            <div className="my-1 border-t border-[var(--color-border)]" />
            <p className={SECTION_LABEL}>{t('sections.essentials')}</p>
            {portal === 'doctor' && (
              <HelpMenuItem
                icon={Keyboard}
                label={t('items.shortcuts')}
                trailing="?"
                onClick={openCheatsheet}
              />
            )}
            <HelpMenuItem icon={RotateCcw} label={t('items.restart_tour')} onClick={restartTour} />
            <LocaleMenuButton onOpen={clearCloseTimer} onModalOpenChange={setLocaleModalOpen} />

            <div className="my-1 border-t border-[var(--color-border)]" />
            <p className={SECTION_LABEL}>{t('sections.support')}</p>
            <HelpMenuItem
              icon={MessageSquare}
              label={t('items.whatsapp')}
              href={buildWhatsAppUrl(userName)}
              onClick={() => setPopoverOpen(false)}
            />
            <HelpMenuItem
              icon={LifeBuoy}
              label={t('items.help_center')}
              href="/ajuda"
              internal
              onClick={() => setPopoverOpen(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <ShortcutsCheatsheet
        open={cheatsheetOpen}
        onClose={() => setCheatsheetOpen(false)}
        portal={portal}
      />
      <WhatsNewModal
        open={whatsnewOpen}
        onClose={() => setWhatsnewOpen(false)}
        entries={CHANGELOG_ENTRIES}
        onMarkSeen={markSeen}
      />
    </div>
  );
}
