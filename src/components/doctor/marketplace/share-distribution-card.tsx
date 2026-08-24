'use client';

import { Instagram, MessageCircle, Linkedin, Twitter, Copy as CopyIcon, Share, Download } from 'lucide-react';
import type { ComponentType } from 'react';
import { useTranslations } from 'next-intl';

interface Props {
  data: { channel: string; count: number }[];
}

const ICONS: Record<string, ComponentType<{ size?: number }>> = {
  instagram: Instagram,
  whatsapp: MessageCircle,
  linkedin: Linkedin,
  x: Twitter,
  copy_link: CopyIcon,
  native: Share,
  download_image: Download,
};

const CHANNEL_LABEL_KEYS: Record<string, 'instagram' | 'whatsapp' | 'linkedin' | 'x' | 'copy_link' | 'native' | 'download_image'> = {
  instagram: 'instagram',
  whatsapp: 'whatsapp',
  linkedin: 'linkedin',
  x: 'x',
  copy_link: 'copy_link',
  native: 'native',
  download_image: 'download_image',
};

export function ShareDistributionCard({ data }: Props) {
  const t = useTranslations('doctor.marketplace.insights_page.share_distribution');
  const channelLabels = {
    instagram: t('channels.instagram'),
    whatsapp: t('channels.whatsapp'),
    linkedin: t('channels.linkedin'),
    x: t('channels.x'),
    copy_link: t('channels.copy_link'),
    native: t('channels.native'),
    download_image: t('channels.download_image'),
  };
  const total = data.reduce((s, d) => s + d.count, 0);

  return (
    <div className="apex-card p-4">
      <h3 className="text-sm font-semibold mb-3">{t('title')}</h3>
      {total === 0 ? (
        <p className="text-xs text-text-muted">
          {t('empty')}
        </p>
      ) : (
        <div className="space-y-2">
          {data.map((d) => {
            const Icon = ICONS[d.channel] ?? CopyIcon;
            const labelKey = CHANNEL_LABEL_KEYS[d.channel];
            const pct = total > 0 ? (d.count / total) * 100 : 0;
            return (
              <div key={d.channel} className="flex items-center gap-2 text-xs">
                <Icon size={12} />
                <span className="capitalize w-20 text-text-muted">
                  {labelKey ? channelLabels[labelKey] : d.channel.replace('_', ' ')}
                </span>
                <div className="flex-1 h-1.5 bg-[var(--material-control)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-primary"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono">{d.count}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
