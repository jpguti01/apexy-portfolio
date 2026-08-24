'use client';
import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ShareModal } from './share-modal';

interface Props {
  contentKind: 'blog' | 'portfolio' | 'recipe' | 'workout' | 'lesson' | 'short' | 'profile';
  contentId: string;
  size?: 'sm' | 'md';
}

export function ShareButton({ contentKind, contentId, size = 'sm' }: Props) {
  const t = useTranslations('doctor.marketplace.share');
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={t('title')}
        aria-label={t('title')}
        className={`inline-flex items-center gap-1 rounded-full transition-colors text-text-muted hover:text-brand-primary ${
          size === 'sm' ? 'p-1.5 text-xs' : 'p-2 text-sm'
        }`}
      >
        <Share2 size={size === 'sm' ? 12 : 14} />
      </button>
      {open && (
        <ShareModal
          contentKind={contentKind}
          contentId={contentId}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
