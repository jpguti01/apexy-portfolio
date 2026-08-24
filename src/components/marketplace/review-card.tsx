"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { StarRatingDisplay } from "./star-rating";
import { timeAgo } from "@/lib/marketplace/time-ago";
import { ReviewReportModal } from "./review-report-modal";

interface Props {
  id: string;
  displayName: string;
  stars: number;
  comment: string | null;
  photoUrl?: string | null;
  createdAt: string;
  replyText: string | null;
  replyCreatedAt: string | null;
  doctorName: string;
}

export function ReviewCard({
  id,
  displayName,
  stars,
  comment,
  photoUrl,
  createdAt,
  replyText,
  replyCreatedAt,
  doctorName,
}: Props) {
  const t = useTranslations("doctor.marketplace.review_card");
  const locale = useLocale();
  const [reportOpen, setReportOpen] = useState(false);

  return (
    <article className="apex-card p-4 space-y-2">
      <header className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-text-primary">{displayName}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <StarRatingDisplay value={stars} />
            <span className="text-[10px] text-text-muted">
              {timeAgo(createdAt, new Date(), locale)}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setReportOpen(true)}
          aria-label={t("report")}
          className="text-text-muted hover:text-orange-400 transition-colors"
        >
          <AlertTriangle size={14} />
        </button>
      </header>
      {comment && (
        <p className="text-sm text-text-muted leading-relaxed whitespace-pre-line">{comment}</p>
      )}
      {photoUrl && (
        <img
          src={photoUrl}
          alt={t("photo_alt")}
          className="rounded-card w-full max-w-xs max-h-72 object-cover mt-2"
          loading="lazy"
        />
      )}
      {replyText && (
        <div className="mt-3 border-l-2 border-brand-primary/30 pl-3 py-1">
          <p className="text-[10px] text-brand-primary font-medium">
            {t("reply_from", { name: doctorName })}
            {replyCreatedAt ? (
              <>
                {" \u00b7 "}
                {timeAgo(replyCreatedAt, new Date(), locale)}
              </>
            ) : null}
          </p>
          <p className="text-sm text-text-muted whitespace-pre-line mt-1">{replyText}</p>
        </div>
      )}
      {reportOpen && <ReviewReportModal reviewId={id} onClose={() => setReportOpen(false)} />}
    </article>
  );
}
