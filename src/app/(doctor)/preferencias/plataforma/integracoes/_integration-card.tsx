'use client';

import { Check, ArrowRight, Bell, Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type IntegrationStatus = 'connected' | 'available' | 'waitlist' | 'requires_marketplace';

interface Props {
  name: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  status: IntegrationStatus;
  onAction: () => void;
}

export function IntegrationCard({ name, description, icon: Icon, status, onAction }: Props) {
  const t = useTranslations('doctor.settings.integrations.card');
  const statusConfig: Record<IntegrationStatus, { label: string; tone: string; cta: string; CtaIcon: typeof ArrowRight }> = {
    connected: {
      label: t('statuses.connected'),
      tone: 'bg-brand-primary/10 text-brand-primary border-brand-primary/20',
      cta: t('ctas.manage'),
      CtaIcon: ArrowRight,
    },
    available: {
      label: t('statuses.available'),
      tone: 'bg-[var(--material-control)] text-text-muted border-[var(--color-border)]',
      cta: t('ctas.configure'),
      CtaIcon: ArrowRight,
    },
    waitlist: {
      label: t('statuses.waitlist'),
      tone: 'bg-[var(--material-control)] text-text-faint border-[var(--color-hairline)]',
      cta: t('ctas.notify_me'),
      CtaIcon: Bell,
    },
    requires_marketplace: {
      label: t('statuses.requires_marketplace'),
      tone: 'bg-[var(--material-control)] text-text-faint border-[var(--color-hairline)]',
      cta: t('ctas.activate_marketplace'),
      CtaIcon: Lock,
    },
  };

  const cfg = statusConfig[status];
  const CtaIcon = cfg.CtaIcon;

  return (
    <article className="bg-surface border border-[var(--color-border)] rounded-card p-5 flex flex-col gap-3 hover:border-[var(--color-border-mid)] transition-colors">
      <header className="flex items-start gap-3">
        <div className="size-10 rounded-input bg-[var(--material-card)] grid place-items-center shrink-0">
          <Icon size={18} className="text-text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-syne text-sm font-bold text-text-primary leading-tight">{name}</h4>
            <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${cfg.tone}`}>
              {status === 'connected' && <Check size={9} className="inline mr-0.5 -mt-px" />}
              {cfg.label}
            </span>
          </div>
          <p className="text-[12.5px] text-text-muted mt-1 leading-snug">{description}</p>
        </div>
      </header>

      <div className="flex justify-end mt-auto pt-1">
        <button
          onClick={onAction}
          className="btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
        >
          {cfg.cta} <CtaIcon size={12} />
        </button>
      </div>
    </article>
  );
}
