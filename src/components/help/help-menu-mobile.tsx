'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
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

type Props = {
  portal: 'patient' | 'doctor';
  userName?: string;
};

const SECTION_LABEL =
  'px-1 pb-2 pt-1 text-[10px] uppercase tracking-[0.1em] text-text-muted';

export function HelpMenuMobile({ portal, userName }: Props) {
  const t = useTranslations('help');
  const router = useRouter();
  const [cheatsheetOpen, setCheatsheetOpen] = useState(false);
  const [whatsnewOpen, setWhatsnewOpen] = useState(false);
  const releaseVersions = useMemo(
    () => CHANGELOG_ENTRIES.map((entry) => `${entry.date}:${entry.slug}`),
    [],
  );
  const { unseen, unseenCount, markSeen } = useChangelogUnseen(releaseVersions);

  async function restartTour() {
    try {
      await fetch('/api/tutorial/complete', { method: 'DELETE' });
    } catch {
      // pula
    }
    const target = portal === 'doctor' ? '/dashboard?tour=1' : '/hoje?tour=1';
    router.push(target);
  }

  return (
    <section
      role="region"
      aria-label={t('items.help')}
      className="material-bar overflow-hidden rounded-cardLg"
    >
      <div className="px-3 pt-3">
        <p className={SECTION_LABEL}>{t('sections.updates')}</p>
        <HelpMenuItem
          icon={Sparkles}
          label={t('items.whats_new')}
          showNewBadge={unseen}
          newCount={unseenCount}
          newBadgeLabel={t('aria.unseen_updates_count', { count: unseenCount })}
          onClick={() => setWhatsnewOpen(true)}
        />
        <PwaInstallButton />
      </div>
      <div className="my-1 border-t border-[var(--color-border)]" />
      <div className="px-3">
        <p className={SECTION_LABEL}>{t('sections.essentials')}</p>
        {portal === 'doctor' && (
          <HelpMenuItem
            icon={Keyboard}
            label={t('items.shortcuts')}
            onClick={() => setCheatsheetOpen(true)}
          />
        )}
        <HelpMenuItem icon={RotateCcw} label={t('items.restart_tour')} onClick={restartTour} />
        <LocaleMenuButton />
      </div>
      <div className="my-1 border-t border-[var(--color-border)]" />
      <div className="px-3 pb-3">
        <p className={SECTION_LABEL}>{t('sections.support')}</p>
        <HelpMenuItem
          icon={MessageSquare}
          label={t('items.whatsapp')}
          href={buildWhatsAppUrl(userName)}
        />
        <HelpMenuItem
          icon={LifeBuoy}
          label={t('items.help_center')}
          href="/ajuda"
          internal
        />
      </div>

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
    </section>
  );
}
