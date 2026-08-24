'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Calendar,
  Code2,
  Globe,
  Plug,
  Webhook,
  KeyRound,
  Megaphone,
  Activity,
  Video,
  MessageSquare,
  Workflow,
  Search,
  Check,
  Sparkles,
} from 'lucide-react';
import { IntegrationCard, type IntegrationStatus } from './_integration-card';
import { ICalModal } from './_modals/ical-modal';
import { EmbedModal } from './_modals/embed-modal';
import { TokensModal } from './_modals/tokens-modal';
import { WebhooksModal } from './_modals/webhooks-modal';
import { PixelsModal } from './_modals/pixels-modal';
import { WaitlistModal } from './_modals/waitlist-modal';
import { WhatsappModal } from './_modals/whatsapp-modal';

type Category = 'calendario' | 'comunicacao' | 'marketing' | 'automacao' | 'dev' | 'wearables';

interface Integration {
  id: string;
  name: string;
  description: string;
  category: Category;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  status: IntegrationStatus;
  action: 'ical' | 'embed' | 'tokens' | 'webhooks' | 'pixels' | 'whatsapp' | 'waitlist';
  waitlistKey?: string;
}

const CATEGORIES: Category[] = [
  'calendario',
  'comunicacao',
  'marketing',
  'automacao',
  'dev',
  'wearables',
];

interface Props {
  siteUrl: string;
  publicSlug: string | null;
  pixels: { meta: string | null; ga4: string | null; tiktok: string | null };
  icalToken: string | null;
  tokens: {
    id: string;
    name: string;
    prefix: string;
    scopes: string[];
    last_used_at: string | null;
    created_at: string;
  }[];
  webhooks: {
    id: string;
    url: string;
    events: string[];
    active: boolean;
    last_delivery_at: string | null;
    last_delivery_status: string | null;
    created_at: string;
  }[];
  whatsapp: {
    configured: boolean;
    instanceName: string | null;
  };
}

export function IntegrationsHub(props: Props) {
  const t = useTranslations('doctor.settings.integrations');
  const [openModal, setOpenModal] = useState<Integration['action'] | null>(null);
  const [waitlistKey, setWaitlistKey] = useState<string | null>(null);
  const [category, setCategory] = useState<Category | 'todas'>('todas');
  const [search, setSearch] = useState('');

  const pixelsCount =
    (props.pixels.meta ? 1 : 0) + (props.pixels.ga4 ? 1 : 0) + (props.pixels.tiktok ? 1 : 0);

  const integrations: Integration[] = useMemo(
    () => [
      {
        id: 'ical',
        name: 'iCal / WebCal',
        description: t('items.ical.description'),
        category: 'calendario',
        icon: Calendar,
        status: props.icalToken ? 'connected' : 'available',
        action: 'ical',
      },
      {
        id: 'embed',
        name: t('items.embed.name'),
        description: t('items.embed.description'),
        category: 'marketing',
        icon: Globe,
        status: props.publicSlug ? 'available' : 'requires_marketplace',
        action: 'embed',
      },
      {
        id: 'pixels',
        name: t('items.pixels.name'),
        description: t('items.pixels.description'),
        category: 'marketing',
        icon: Megaphone,
        status: pixelsCount > 0 ? 'connected' : 'available',
        action: 'pixels',
      },
      {
        id: 'webhooks',
        name: 'Webhooks',
        description: t('items.webhooks.description'),
        category: 'automacao',
        icon: Webhook,
        status: props.webhooks.length > 0 ? 'connected' : 'available',
        action: 'webhooks',
      },
      {
        id: 'tokens',
        name: 'API Tokens',
        description: t('items.tokens.description'),
        category: 'dev',
        icon: KeyRound,
        status: props.tokens.length > 0 ? 'connected' : 'available',
        action: 'tokens',
      },
      // === Waitlist ===
      {
        id: 'google-calendar',
        name: 'Google Calendar (2 vias)',
        description: t('items.google_calendar.description'),
        category: 'calendario',
        icon: Calendar,
        status: 'waitlist',
        action: 'waitlist',
        waitlistKey: 'google-calendar',
      },
      {
        id: 'outlook',
        name: 'Microsoft Outlook',
        description: t('items.outlook.description'),
        category: 'calendario',
        icon: Calendar,
        status: 'waitlist',
        action: 'waitlist',
        waitlistKey: 'outlook',
      },
      {
        id: 'zoom',
        name: 'Zoom',
        description: t('items.zoom.description'),
        category: 'comunicacao',
        icon: Video,
        status: 'waitlist',
        action: 'waitlist',
        waitlistKey: 'zoom',
      },
      {
        id: 'meet',
        name: 'Google Meet',
        description: t('items.meet.description'),
        category: 'comunicacao',
        icon: Video,
        status: 'waitlist',
        action: 'waitlist',
        waitlistKey: 'google-meet',
      },
      {
        id: 'whatsapp-business',
        name: 'WhatsApp dedicado',
        description: t('items.whatsapp_business.description'),
        category: 'comunicacao',
        icon: MessageSquare,
        status: props.whatsapp.configured ? 'connected' : 'available',
        action: 'whatsapp',
      },
      {
        id: 'slack',
        name: 'Slack',
        description: t('items.slack.description'),
        category: 'comunicacao',
        icon: MessageSquare,
        status: 'waitlist',
        action: 'waitlist',
        waitlistKey: 'slack',
      },
      {
        id: 'mailchimp',
        name: 'Mailchimp',
        description: t('items.mailchimp.description'),
        category: 'marketing',
        icon: Megaphone,
        status: 'waitlist',
        action: 'waitlist',
        waitlistKey: 'mailchimp',
      },
      {
        id: 'brevo',
        name: 'Brevo (ex-Sendinblue)',
        description: t('items.brevo.description'),
        category: 'marketing',
        icon: Megaphone,
        status: 'waitlist',
        action: 'waitlist',
        waitlistKey: 'brevo',
      },
      {
        id: 'zapier',
        name: 'Zapier',
        description: t('items.zapier.description'),
        category: 'automacao',
        icon: Workflow,
        status: 'waitlist',
        action: 'waitlist',
        waitlistKey: 'zapier',
      },
      {
        id: 'make',
        name: 'Make (Integromat)',
        description: t('items.make.description'),
        category: 'automacao',
        icon: Workflow,
        status: 'waitlist',
        action: 'waitlist',
        waitlistKey: 'make',
      },
      {
        id: 'junction',
        name: 'Wearables (Apexy Connect)',
        description: t('items.junction.description'),
        category: 'wearables',
        icon: Activity,
        status: 'waitlist',
        action: 'waitlist',
        waitlistKey: 'junction-wearables',
      },
      {
        id: 'notion',
        name: 'Notion',
        description: t('items.notion.description'),
        category: 'dev',
        icon: Code2,
        status: 'waitlist',
        action: 'waitlist',
        waitlistKey: 'notion',
      },
    ],
    [
      props.icalToken,
      pixelsCount,
      props.webhooks.length,
      props.tokens.length,
      props.publicSlug,
      props.whatsapp.configured,
      t,
    ],
  );

  const filtered = integrations.filter((i) => {
    if (category !== 'todas' && i.category !== category) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const connectedCount = integrations.filter((i) => i.status === 'connected').length;
  const totalAvailable = integrations.filter(
    (i) => i.status === 'connected' || i.status === 'available',
  ).length;

  return (
    <>
      <section className="relative overflow-hidden bg-surface border border-[var(--color-border)] rounded-card p-6">
        <div className="relative flex items-start justify-between gap-6 flex-wrap">
          <div className="flex items-start gap-3 max-w-[520px]">
            <div className="size-10 rounded-input bg-brand-primary/10 grid place-items-center shrink-0">
              <Plug size={18} className="text-brand-primary" />
            </div>
            <div>
              <h3 className="heading-card text-base flex items-center gap-2">
                {t('hero.title')}
                <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary">
                  <Sparkles size={9} /> {t('hero.badge')}
                </span>
              </h3>
              <p className="meta mt-1">
                {t('hero.body')}
              </p>
            </div>
          </div>

          <div className="flex items-stretch gap-2">
            <div className="rounded-input border border-[var(--color-border)] bg-[var(--material-card)] px-4 py-2 text-center">
              <p className="font-syne text-2xl font-bold text-text-primary numeric leading-tight">
                {connectedCount}
              </p>
              <p className="text-[10px] text-text-muted uppercase tracking-wider">{t('stats.connected')}</p>
            </div>
            <div className="rounded-input border border-[var(--color-border)] bg-[var(--material-card)] px-4 py-2 text-center">
              <p className="font-syne text-2xl font-bold text-text-primary numeric leading-tight">
                {totalAvailable}
              </p>
              <p className="text-[10px] text-text-muted uppercase tracking-wider">{t('stats.available')}</p>
            </div>
            <div className="rounded-input border border-[var(--color-border)] bg-[var(--material-card)] px-4 py-2 text-center">
              <p className="font-syne text-2xl font-bold text-text-primary numeric leading-tight">
                {integrations.length}
              </p>
              <p className="text-[10px] text-text-muted uppercase tracking-wider">{t('stats.catalog')}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('search_placeholder')}
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input pl-9 pr-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary/40"
            />
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            <CategoryChip active={category === 'todas'} onClick={() => setCategory('todas')}>
              {t('categories.all')}
            </CategoryChip>
            {CATEGORIES.map((c) => (
              <CategoryChip
                key={c}
                active={category === c}
                onClick={() => setCategory(c)}
              >
                {t(`categories.${c}`)}
              </CategoryChip>
            ))}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((i) => (
          <IntegrationCard
            key={i.id}
            name={i.name}
            description={i.description}
            icon={i.icon}
            status={i.status}
            onAction={() => {
              if (i.action === 'waitlist') {
                setWaitlistKey(i.waitlistKey ?? i.id);
                setOpenModal('waitlist');
              } else {
                setOpenModal(i.action);
              }
            }}
          />
        ))}
        {filtered.length === 0 && (
          <div className="md:col-span-2 bg-surface border border-[var(--color-border)] rounded-card p-8 text-center">
            <p className="text-sm text-text-muted">{t('empty')}</p>
          </div>
        )}
      </section>

      <section className="bg-surface border border-[var(--color-border)] rounded-card p-5">
        <div className="flex items-start gap-3">
          <Check size={16} className="text-brand-primary shrink-0 mt-0.5" />
          <div>
            <h4 className="font-syne text-sm font-bold text-text-primary">{t('suggest.title')}</h4>
            <p className="meta mt-0.5">
              {t('suggest.body')}
            </p>
            <button
              onClick={() => {
                setWaitlistKey('custom-integration');
                setOpenModal('waitlist');
              }}
              className="btn-secondary px-3 py-1.5 text-xs mt-3 inline-flex items-center gap-1.5"
            >
              {t('suggest.cta')}
            </button>
          </div>
        </div>
      </section>

      {/* MODALS */}
      {openModal === 'ical' && (
        <ICalModal
          siteUrl={props.siteUrl}
          initialToken={props.icalToken}
          onClose={() => setOpenModal(null)}
        />
      )}
      {openModal === 'embed' && (
        <EmbedModal
          siteUrl={props.siteUrl}
          publicSlug={props.publicSlug}
          onClose={() => setOpenModal(null)}
        />
      )}
      {openModal === 'tokens' && (
        <TokensModal initialTokens={props.tokens} onClose={() => setOpenModal(null)} />
      )}
      {openModal === 'webhooks' && (
        <WebhooksModal initialWebhooks={props.webhooks} onClose={() => setOpenModal(null)} />
      )}
      {openModal === 'pixels' && (
        <PixelsModal initialPixels={props.pixels} onClose={() => setOpenModal(null)} />
      )}
      {openModal === 'whatsapp' && (
        <WhatsappModal
          siteUrl={props.siteUrl}
          configured={props.whatsapp.configured}
          instanceName={props.whatsapp.instanceName}
          onClose={() => setOpenModal(null)}
        />
      )}
      {openModal === 'waitlist' && waitlistKey && (
        <WaitlistModal featureKey={waitlistKey} onClose={() => setOpenModal(null)} />
      )}
    </>
  );
}

function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-[12px] border transition-colors ${
        active
          ? 'border-brand-primary/40 bg-brand-primary/10 text-text-primary'
          : 'border-[var(--color-border)] text-text-muted hover:text-text-primary'
      }`}
    >
      {children}
    </button>
  );
}
