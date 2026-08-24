'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';

interface Props {
  ogPreviewUrl: string;
}

export function OgPreview({ ogPreviewUrl }: Props) {
  const t = useTranslations('doctor.marketplace.og_preview');
  const [variant, setVariant] = useState<'feed' | 'story'>('feed');
  const url = `${ogPreviewUrl}?variant=${variant}`;

  return (
    <div className="space-y-2">
      <div className="flex gap-1">
        <button
          type="button"
          onClick={() => setVariant('feed')}
          className={`text-[10px] px-2 py-1 rounded-full ${
            variant === 'feed' ? 'bg-brand-primary text-bg-app' : 'text-text-muted'
          }`}
        >
          {t('feed')}
        </button>
        <button
          type="button"
          onClick={() => setVariant('story')}
          className={`text-[10px] px-2 py-1 rounded-full ${
            variant === 'story' ? 'bg-brand-primary text-bg-app' : 'text-text-muted'
          }`}
        >
          {t('story')}
        </button>
      </div>
      <div
        className="rounded-lg overflow-hidden border border-[var(--color-border)] bg-[var(--material-control)]"
        style={{ aspectRatio: variant === 'feed' ? '1200/630' : '1080/1920', maxHeight: 360 }}
      >
        { }
        <img
          src={url}
          alt={t('alt')}
          loading="eager"
          className="w-full h-full object-contain"
        />
      </div>
    </div>
  );
}
