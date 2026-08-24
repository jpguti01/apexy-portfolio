import { StarRatingDisplay } from "@/components/marketplace/star-rating";
import { timeAgo } from "@/lib/marketplace/time-ago";
import { ReviewReportActions } from "./review-report-actions";

export interface ReviewReportItem {
  id: string;
  reason: string;
  status: string;
  created_at: string;
  reviewId: string;
  reviewDisplayName: string;
  reviewStars: number;
  reviewComment: string | null;
  reviewCreatedAt: string;
  doctorName: string;
}

export function ReviewReportRow({ report }: { report: ReviewReportItem }) {
  return (
    <article className="apex-card p-5 space-y-4">
      <header className="flex items-center justify-between gap-2">
        <p className="text-xs text-text-muted">Reportado {timeAgo(report.created_at)}</p>
        <span className="text-[10px] uppercase tracking-wider text-text-muted">{report.status}</span>
      </header>
      <div>
        <p className="text-[10px] text-text-muted uppercase tracking-wider mb-1">Motivo</p>
        <p className="text-sm text-text-primary">{report.reason}</p>
      </div>
      <div className="border-t border-[var(--color-border)] pt-3">
        <p className="text-[10px] text-text-muted uppercase tracking-wider mb-1">Review original</p>
        <div className="flex items-center gap-2 mb-1">
          <p className="text-sm font-medium text-text-primary">{report.reviewDisplayName}</p>
          <StarRatingDisplay value={report.reviewStars} size={12} />
          <span className="text-[10px] text-text-muted">{timeAgo(report.reviewCreatedAt)}</span>
        </div>
        {report.reviewComment && (
          <p className="text-sm text-text-muted whitespace-pre-line">{report.reviewComment}</p>
        )}
        <p className="text-[10px] text-text-muted mt-2">Médico: {report.doctorName}</p>
      </div>
      {report.status === "pending" && <ReviewReportActions reportId={report.id} />}
    </article>
  );
}
