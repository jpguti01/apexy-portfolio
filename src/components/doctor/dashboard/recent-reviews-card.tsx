"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { StarRatingDisplay } from "@/components/marketplace/star-rating";
import { timeAgo } from "@/lib/marketplace/time-ago";
import { ReplyForm } from "./reply-form";

export interface RecentReviewItem {
  id: string;
  display_name: string;
  stars: number;
  comment: string | null;
  created_at: string;
  reply_text: string | null;
  reply_created_at: string | null;
}

interface Props {
  reviews: RecentReviewItem[];
}

const REPLY_WINDOW_MS = 7 * 86400_000;

export function RecentReviewsCard({ reviews }: Props) {
  const t = useTranslations("doctor.dashboard.recent_reviews");
  const locale = useLocale();
  const [editing, setEditing] = useState<string | null>(null);

  if (reviews.length === 0) {
    return (
      <section>
        <h2 className="text-sm font-semibold text-text-primary mb-3">{t("title")}</h2>
        <p className="text-xs text-text-muted">{t("empty")}</p>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-sm font-semibold text-text-primary mb-3">{t("title")}</h2>
      <ul className="space-y-3">
        {reviews.map((r) => {
          const replyEditable = r.reply_created_at
            ? new Date(r.reply_created_at).getTime() > Date.now() - REPLY_WINDOW_MS
            : true;
          const isEditing = editing === r.id;
          return (
            <li key={r.id} className="apex-card p-4 space-y-2">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-text-primary">{r.display_name}</p>
                <StarRatingDisplay value={r.stars} />
                <span className="text-[10px] text-text-muted ml-auto">{timeAgo(r.created_at, new Date(), locale)}</span>
              </div>
              {r.comment && (
                <p className="text-sm text-text-muted whitespace-pre-line">{r.comment}</p>
              )}

              {r.reply_text && !isEditing && (
                <div className="border-l-2 border-brand-primary/30 pl-3 py-1">
                  <p className="text-[10px] text-brand-primary font-medium">
                    {t("your_reply")} {r.reply_created_at ? `· ${timeAgo(r.reply_created_at, new Date(), locale)}` : ""}
                  </p>
                  <p className="text-sm text-text-muted whitespace-pre-line mt-1">{r.reply_text}</p>
                </div>
              )}

              {isEditing ? (
                <ReplyForm
                  reviewId={r.id}
                  initialText={r.reply_text ?? undefined}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <div className="flex justify-end">
                  {!r.reply_text && (
                    <button
                      onClick={() => setEditing(r.id)}
                      className="text-xs text-brand-primary underline"
                    >
                      {t("reply")}
                    </button>
                  )}
                  {r.reply_text && replyEditable && (
                    <button
                      onClick={() => setEditing(r.id)}
                      className="text-xs text-brand-primary underline"
                    >
                      {t("edit_reply")}
                    </button>
                  )}
                  {r.reply_text && !replyEditable && (
                    <span className="text-[10px] text-text-muted">{t("reply_locked")}</span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
