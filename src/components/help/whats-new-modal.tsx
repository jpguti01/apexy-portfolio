'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  CalendarDays,
  Languages,
  LayoutDashboard,
  Megaphone,
  Palette,
  QrCode,
  Ruler,
  Sparkles,
  Store,
  X,
  type LucideIcon,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import type { ChangelogEntry } from '@/lib/changelog/types';

type Props = {
  open: boolean;
  onClose: () => void;
  entries: ChangelogEntry[];
  onMarkSeen: () => void;
};

const ICONS: Record<string, LucideIcon> = {
  'badge-check': BadgeCheck,
  'bell-ring': BellRing,
  dashboard: LayoutDashboard,
  languages: Languages,
  megaphone: Megaphone,
  palette: Palette,
  'qr-code': QrCode,
  ruler: Ruler,
  sparkles: Sparkles,
  store: Store,
};

function formatDate(iso: string, locale: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
}

function getTranslation(entry: ChangelogEntry, locale: string) {
  return entry.translations?.[locale] ?? entry.translations?.[locale.split('-')[0]];
}

function entryText(entry: ChangelogEntry, locale: string) {
  const tr = getTranslation(entry, locale);
  return {
    title: tr?.title ?? entry.title,
    category: tr?.category ?? entry.category,
    audience: tr?.audience ?? entry.audience,
    summary: tr?.summary ?? entry.summary,
    impact: tr?.impact ?? entry.impact,
    ctaLabel: tr?.ctaLabel ?? entry.ctaLabel,
    body: tr?.body ?? entry.body,
  };
}

export function WhatsNewModal({ open, onClose, entries, onMarkSeen }: Props) {
  const t = useTranslations('help.whats_new_modal');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement>(null);
  const featured = useMemo(() => entries.find((entry) => entry.featured) ?? entries[0], [entries]);
  useFocusTrap(open, dialogRef, onClose);

  useEffect(() => {
    if (open) onMarkSeen();
  }, [open, onMarkSeen]);

  const featuredText = featured ? entryText(featured, locale) : null;
  const FeaturedIcon = featured ? ICONS[featured.icon] ?? Sparkles : Sparkles;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="whatsnew-title"
            className="material-bar flex max-h-[86vh] w-full max-w-[720px] flex-col overflow-hidden rounded-2xl"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <header className="border-b border-[var(--color-border)] px-5 py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="mb-1 flex items-center gap-2">
                    <Sparkles size={16} className="text-brand-primary" />
                    <h2 id="whatsnew-title" className="font-syne text-base font-semibold text-text-primary">
                      {t('title')}
                    </h2>
                  </div>
                  <p className="max-w-xl text-xs leading-relaxed text-text-muted">
                    {t('subtitle')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('close')}
                  className="apple-quiet-button flex h-8 w-8 flex-shrink-0 items-center justify-center"
                >
                  <X size={14} />
                </button>
              </div>
            </header>

            <div className="overflow-y-auto px-5 py-4">
              {entries.length === 0 && (
                <p className="rounded-card border border-[var(--color-border)] bg-[var(--material-card)] p-4 text-sm text-text-muted">
                  {t('empty')}
                </p>
              )}

              {featured && featuredText && (
                <section className="mb-4 rounded-card border border-brand-primary-soft-30 bg-brand-primary-soft-10 p-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase text-brand-primary">
                      <FeaturedIcon size={14} />
                      {t('featured')}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] uppercase text-text-muted">
                      <CalendarDays size={12} />
                      {formatDate(featured.date, locale)}
                    </div>
                  </div>
                  <h3 className="font-syne text-xl font-bold leading-tight text-text-primary">
                    {featuredText.title}
                  </h3>
                  {featuredText.summary && (
                    <p className="mt-2 text-sm leading-relaxed text-text-muted">
                      {featuredText.summary}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {featuredText.category && (
                      <span className="rounded-full border border-[var(--color-border)] px-2.5 py-1 text-[10px] uppercase text-text-muted">
                        {featuredText.category}
                      </span>
                    )}
                    {featuredText.audience && (
                      <span className="rounded-full border border-[var(--color-border)] px-2.5 py-1 text-[10px] uppercase text-text-muted">
                        {featuredText.audience}
                      </span>
                    )}
                  </div>
                </section>
              )}

              <div className="mb-3 flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase text-text-muted">
                  {t('timeline')}
                </p>
                <p className="text-[10px] text-text-muted">
                  {t('count', { count: entries.length })}
                </p>
              </div>

              <div className="space-y-3">
                {entries.map((entry) => {
                  const text = entryText(entry, locale);
                  const Icon = ICONS[entry.icon] ?? Sparkles;
                  return (
                    <article
                      key={entry.slug}
                      className="rounded-card border border-[var(--color-border)] bg-[var(--material-card)] p-4"
                    >
                      <div className="mb-2 flex items-start gap-3">
                        <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-input bg-[var(--material-control)] text-brand-primary">
                          <Icon size={16} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <p className="text-[10px] uppercase text-text-muted">
                              {formatDate(entry.date, locale)}
                            </p>
                            {entry.featured && (
                              <span className="rounded-full bg-brand-primary-soft-15 px-2 py-0.5 text-[9px] font-semibold uppercase text-brand-primary">
                                {t('latest')}
                              </span>
                            )}
                          </div>
                          <h3 className="font-syne text-sm font-semibold text-text-primary">
                            {text.title}
                          </h3>
                        </div>
                      </div>

                      {text.summary && (
                        <p className="mb-2 text-sm leading-relaxed text-text-muted">
                          {text.summary}
                        </p>
                      )}

                      <div className="text-sm leading-relaxed text-text-muted [&_a]:text-brand-primary [&_p]:my-1 [&_strong]:text-text-primary">
                        <ReactMarkdown>{text.body}</ReactMarkdown>
                      </div>

                      {text.impact && (
                        <div className="mt-3 rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2">
                            <p className="text-[10px] font-semibold uppercase text-text-muted">
                            {t('impact')}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-text-primary">
                            {text.impact}
                          </p>
                        </div>
                      )}

                      {(text.category || text.audience || (entry.ctaHref && text.ctaLabel)) && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {text.category && (
                            <span className="rounded-full border border-[var(--color-border)] px-2.5 py-1 text-[10px] text-text-muted">
                              {text.category}
                            </span>
                          )}
                          {text.audience && (
                            <span className="rounded-full border border-[var(--color-border)] px-2.5 py-1 text-[10px] text-text-muted">
                              {text.audience}
                            </span>
                          )}
                          {entry.ctaHref && text.ctaLabel && (
                            <a
                              href={entry.ctaHref}
                              className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-3 py-1.5 text-[11px] font-semibold text-on-primary transition-opacity hover:opacity-90"
                              onClick={onClose}
                            >
                              {text.ctaLabel}
                              <ArrowRight size={12} />
                            </a>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
