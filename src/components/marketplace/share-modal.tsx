'use client';
import { useEffect, useState } from 'react';
import { X, Copy, Check, Instagram, MessageCircle, Linkedin, Twitter, Download, Share } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { OgPreview } from './og-preview';

interface Props {
  contentKind: 'blog' | 'portfolio' | 'recipe' | 'workout' | 'lesson' | 'short' | 'profile';
  contentId: string;
  onClose: () => void;
}

interface ShareLinkResponse {
  slug: string;
  shortUrl: string;
  captions: Record<string, string>;
  ogPreviewUrl: string;
}

const CHANNEL_LABELS = {
  instagram: { label: 'Instagram', Icon: Instagram },
  whatsapp: { label: 'WhatsApp', Icon: MessageCircle },
  linkedin: { label: 'LinkedIn', Icon: Linkedin },
  x: { label: 'X', Icon: Twitter },
} as const;

type ChannelKey = keyof typeof CHANNEL_LABELS;

export function ShareModal({ contentKind, contentId, onClose }: Props) {
  const t = useTranslations('doctor.marketplace.share');
  const [data, setData] = useState<ShareLinkResponse | null>(null);
  const [activeChannel, setActiveChannel] = useState<ChannelKey>('whatsapp');
  const [editedCaption, setEditedCaption] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/marketplace/share-link', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content_kind: contentKind, content_id: contentId }),
    })
      .then(async (r) => {
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          throw new Error(j.error ?? 'fetch_failed');
        }
        return r.json() as Promise<ShareLinkResponse>;
      })
      .then((d) => {
        setData(d);
        setEditedCaption(d.captions[activeChannel] ?? '');
      })
      .catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentKind, contentId]);

  useEffect(() => {
    if (data) setEditedCaption(data.captions[activeChannel] ?? '');
  }, [activeChannel, data]);

  const fireEvent = async (channel: string) => {
    fetch('/api/marketplace/share-event', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content_kind: contentKind, content_id: contentId, channel }),
    }).catch(() => {});
  };

  const copyLink = async () => {
    if (!data) return;
    await fireEvent('copy_link');
    await navigator.clipboard.writeText(data.shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const openWhatsApp = async () => {
    if (!data) return;
    await fireEvent('whatsapp');
    const text = `${editedCaption}\n\n${data.shortUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const openLinkedIn = async () => {
    if (!data) return;
    await fireEvent('linkedin');
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(data.shortUrl)}`, '_blank');
  };

  const openX = async () => {
    if (!data) return;
    await fireEvent('x');
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(editedCaption)}&url=${encodeURIComponent(data.shortUrl)}`, '_blank');
  };

  const openInstagram = async () => {
    if (!data) return;
    await fireEvent('instagram');
    await navigator.clipboard.writeText(editedCaption);
    alert(t('instagram_copied'));
    window.open('https://www.instagram.com', '_blank');
  };

  const downloadImage = async () => {
    if (!data) return;
    await fireEvent('download_image');
    const url = `${data.ogPreviewUrl}?variant=story`;
    const blob = await fetch(url).then((r) => r.blob());
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = `apexy-${contentKind}-${contentId}.png`;
    a.click();
    URL.revokeObjectURL(objUrl);
  };

  const nativeShare = async () => {
    if (!data || typeof navigator === 'undefined' || !('share' in navigator)) return;
    await fireEvent('native');
    await (navigator as unknown as { share: (data: { title: string; text: string; url: string }) => Promise<void> }).share({
      title: editedCaption.slice(0, 60),
      text: editedCaption,
      url: data.shortUrl,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="apex-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('title')}</h2>
          <button onClick={onClose} className="p-1 text-text-muted hover:text-text-primary" aria-label={t('close')}>
            <X size={18} />
          </button>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        {!data ? (
          <p className="text-xs text-text-muted text-center py-6">{t('generating')}</p>
        ) : (
          <>
            <OgPreview ogPreviewUrl={data.ogPreviewUrl} />

            <div className="flex items-center gap-2">
              <input
                readOnly
                value={data.shortUrl}
                className="flex-1 text-xs bg-[var(--material-control)] border border-[var(--color-border)] rounded-full px-3 py-2"
              />
              <button
                onClick={copyLink}
                className="text-xs px-3 py-2 rounded-full bg-brand-primary text-bg-app inline-flex items-center gap-1"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? t('copied') : t('copy')}
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex gap-1 flex-wrap">
                {(Object.keys(CHANNEL_LABELS) as ChannelKey[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => setActiveChannel(c)}
                    className={`text-xs px-3 py-1.5 rounded-full transition-colors ${
                      activeChannel === c
                        ? 'bg-brand-primary-soft-15 text-brand-primary font-medium'
                        : 'text-text-muted hover:text-text-primary'
                    }`}
                  >
                    {CHANNEL_LABELS[c].label}
                  </button>
                ))}
              </div>
              <textarea
                value={editedCaption}
                onChange={(e) => setEditedCaption(e.target.value)}
                rows={4}
                className="w-full text-xs bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button onClick={openInstagram} className="apex-cta-pill text-sm py-2 inline-flex items-center justify-center gap-2">
                <Instagram size={14} /> Instagram
              </button>
              <button onClick={openWhatsApp} className="apex-cta-pill text-sm py-2 inline-flex items-center justify-center gap-2">
                <MessageCircle size={14} /> WhatsApp
              </button>
              <button onClick={openLinkedIn} className="apex-cta-pill text-sm py-2 inline-flex items-center justify-center gap-2">
                <Linkedin size={14} /> LinkedIn
              </button>
              <button onClick={openX} className="apex-cta-pill text-sm py-2 inline-flex items-center justify-center gap-2">
                <Twitter size={14} /> X
              </button>
              <button onClick={downloadImage} className="apex-cta-pill text-sm py-2 inline-flex items-center justify-center gap-2 col-span-2">
                <Download size={14} /> {t('download_story')}
              </button>
              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button onClick={nativeShare} className="apex-cta-pill text-sm py-2 inline-flex items-center justify-center gap-2 col-span-2">
                  <Share size={14} /> {t('native_share')}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
