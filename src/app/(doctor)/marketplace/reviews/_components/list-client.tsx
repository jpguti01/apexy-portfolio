"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Flag } from "lucide-react";
import { StarRatingDisplay } from "@/components/marketplace/star-rating";
import { TrustBadge } from "@/components/marketplace/trust-badge";
import { ReportReviewModal } from "@/components/doctor/marketplace/report-review-modal";
import { timeAgo } from "@/lib/marketplace/time-ago";

interface Review {
  id: string;
  display_name: string;
  stars: number;
  comment: string | null;
  created_at: string;
  reply_text: string | null;
  reply_created_at: string | null;
  status: string;
}

interface InlineReply {
  text: string;
  created_at: string;
}

export function RecentReviewsListClient({ reviews }: { reviews: Review[] }) {
  const t = useTranslations("doctor.marketplace.reviews_list");
  const locale = useLocale();
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<Set<string>>(new Set());
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [submittedReplies, setSubmittedReplies] = useState<Record<string, InlineReply>>({});
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const startReply = (id: string) => {
    setReplyingId(id);
    setReplyText("");
    setReplyError(null);
  };

  const cancelReply = () => {
    setReplyingId(null);
    setReplyText("");
    setReplyError(null);
  };

  const submitReply = async (id: string) => {
    const text = replyText.trim();
    if (text.length < 1) {
      setReplyError(t("errors.empty"));
      return;
    }
    if (text.length > 1000) {
      setReplyError(t("errors.max"));
      return;
    }
    setReplyBusy(true);
    setReplyError(null);
    try {
      const res = await fetch(`/api/reviews/${id}/reply`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "failed");
      setSubmittedReplies((prev) => ({
        ...prev,
        [id]: { text, created_at: new Date().toISOString() },
      }));
      setReplyingId(null);
      setReplyText("");
    } catch (e) {
      setReplyError(e instanceof Error ? e.message : t("errors.send"));
    } finally {
      setReplyBusy(false);
    }
  };

  if (reviews.length === 0) {
    return (
      <div className="apex-card p-6 text-center text-sm text-text-muted">
        {t("empty")}
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {reviews.map((r) => {
        const isReported = reportedIds.has(r.id) || r.status === "reported";
        const isHidden = r.status === "hidden";
        const liveReply = submittedReplies[r.id] ?? null;
        const reply = liveReply ?? (r.reply_text ? { text: r.reply_text, created_at: r.reply_created_at ?? r.created_at } : null);
        const isReplying = replyingId === r.id;

        return (
          <li
            key={r.id}
            className={`apex-card p-4 space-y-2 ${isHidden ? "opacity-50" : ""}`}
          >
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-medium">{r.display_name}</p>
                <StarRatingDisplay value={r.stars} />
                <TrustBadge size="sm" />
                {isReported && (
                  <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                    {t("reported")}
                  </span>
                )}
                {isHidden && (
                  <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-text-muted/20 text-text-muted">
                    {t("hidden")}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-text-muted">{timeAgo(r.created_at, new Date(), locale)}</span>
            </div>

            {r.comment && (
              <p className="text-sm text-text-muted whitespace-pre-line">{r.comment}</p>
            )}

            {reply && (
              <div className="border-l-2 border-brand-primary/30 pl-3 py-1">
                <p className="text-[10px] text-brand-primary font-medium">
                  {t("your_reply")} · {timeAgo(reply.created_at, new Date(), locale)}
                </p>
                <p className="text-sm text-text-muted whitespace-pre-line mt-1">{reply.text}</p>
              </div>
            )}

            {isReplying && (
              <div className="apex-card p-3 space-y-2 border-l-2 border-brand-primary">
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={t("placeholder")}
                  rows={3}
                  maxLength={1000}
                  className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-2"
                  autoFocus
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-text-muted">{replyText.length}/1000</span>
                  {replyError && <span className="text-[10px] text-red-400">{replyError}</span>}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={cancelReply}
                      disabled={replyBusy}
                      className="text-xs text-text-muted px-2"
                    >
                      {t("cancel")}
                    </button>
                    <button
                      type="button"
                      onClick={() => submitReply(r.id)}
                      disabled={replyBusy || replyText.trim().length < 1}
                      className="text-xs px-3 py-1.5 rounded-full bg-brand-primary text-bg-app font-medium disabled:opacity-50"
                    >
                      {replyBusy ? t("sending") : t("reply")}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!isReported && !isHidden && (
              <div className="flex justify-end gap-2 text-xs">
                {!reply && !isReplying && (
                  <button
                    type="button"
                    onClick={() => startReply(r.id)}
                    className="text-brand-primary underline"
                  >
                    {t("reply")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReportingId(r.id)}
                  className="text-text-muted hover:text-red-400 inline-flex items-center gap-1"
                >
                  <Flag size={11} /> {t("report")}
                </button>
              </div>
            )}
          </li>
        );
      })}

      {reportingId && (
        <ReportReviewModal
          reviewId={reportingId}
          onClose={() => setReportingId(null)}
          onReported={() => {
            setReportedIds((s) => {
              const next = new Set(s);
              next.add(reportingId);
              return next;
            });
          }}
        />
      )}
    </ul>
  );
}
