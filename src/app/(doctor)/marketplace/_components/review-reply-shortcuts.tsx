'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { CheckCircle2, MessageCircle, Send } from 'lucide-react';
import { StarRatingDisplay } from '@/components/marketplace/star-rating';
import { timeAgo } from '@/lib/marketplace/time-ago';
import type { RecentReviewItem } from '@/components/doctor/dashboard/recent-reviews-card';

interface Props {
  reviews: RecentReviewItem[];
}

export function ReviewReplyShortcuts({ reviews }: Props) {
  const t = useTranslations('doctor.marketplace.reviews_shortcuts');
  const locale = useLocale();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [localReplies, setLocalReplies] = useState<Record<string, string>>({});
  const visibleReviews = reviews.slice(0, 3);
  const templates = [
    {
      label: t('templates.thank.label'),
      build: (name: string) => t('templates.thank.body', { name }),
    },
    {
      label: t('templates.next_step.label'),
      build: (name: string) => t('templates.next_step.body', { name }),
    },
    {
      label: t('templates.celebrate.label'),
      build: (name: string) => t('templates.celebrate.body', { name }),
    },
  ];

  const submit = async (review: RecentReviewItem, text: string) => {
    setBusyId(review.id);
    try {
      const res = await fetch(`/api/reviews/${review.id}/reply`, {
        method: review.reply_text ? 'PATCH' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (res.ok) setLocalReplies((current) => ({ ...current, [review.id]: text }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="apex-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold">
            <MessageCircle size={12} /> {t('eyebrow')}
          </p>
          <h2 className="mt-2 font-syne text-xl font-extrabold text-text-primary">{t('title')}</h2>
        </div>
        <a href="/marketplace/reviews" className="text-xs font-semibold text-brand-primary underline">
          {t('view_all')}
        </a>
      </div>

      {visibleReviews.length === 0 ? (
        <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-4 text-sm text-text-muted">
          {t('empty')}
        </p>
      ) : (
        <div className="space-y-3">
          {visibleReviews.map((review) => {
            const firstName = review.display_name.split(' ')[0] || review.display_name;
            const reply = localReplies[review.id] ?? review.reply_text;
            return (
              <article key={review.id} className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-text-primary">{review.display_name}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <StarRatingDisplay value={review.stars} />
                      <span className="text-[10px] text-text-muted">{timeAgo(review.created_at, new Date(), locale)}</span>
                    </div>
                  </div>
                  {reply && <CheckCircle2 size={16} className="text-brand-primary" />}
                </div>
                {review.comment && <p className="mt-2 text-xs leading-relaxed text-text-muted line-clamp-2">{review.comment}</p>}
                {reply ? (
                  <p className="mt-3 rounded-xl border border-brand-primary/20 bg-brand-primary-soft-10 p-3 text-xs text-text-primary">
                    {reply}
                  </p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {templates.map((template) => (
                      <button
                        key={template.label}
                        type="button"
                        disabled={busyId === review.id}
                        onClick={() => submit(review, template.build(firstName))}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] px-3 py-1.5 text-xs font-semibold text-text-muted transition-colors hover:border-brand-primary/50 hover:text-brand-primary disabled:opacity-50"
                      >
                        <Send size={11} /> {template.label}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
