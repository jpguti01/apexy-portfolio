import { StarRatingDisplay } from "./star-rating";
import type { DoctorReviewSummary } from "@/lib/marketplace/reviews";

export function ReviewSummary({ summary }: { summary: DoctorReviewSummary }) {
  const max = Math.max(...Object.values(summary.breakdown));
  return (
    <div className="apex-card p-5">
      <div className="flex items-baseline gap-3">
        <p className="font-syne text-3xl font-extrabold text-text-primary">
          {summary.average.toFixed(1).replace(".", ",")}
        </p>
        <StarRatingDisplay value={Math.round(summary.average)} size={16} />
        <p className="text-xs text-text-muted">· {summary.total} avaliação{summary.total > 1 ? "es" : ""}</p>
      </div>
      <ul className="mt-3 space-y-1">
        {[5, 4, 3, 2, 1].map((s) => {
          const count = summary.breakdown[s as 1 | 2 | 3 | 4 | 5] ?? 0;
          const pct = max > 0 ? (count / max) * 100 : 0;
          return (
            <li key={s} className="flex items-center gap-2 text-[11px]">
              <span className="w-3 text-text-muted">{s}</span>
              <div className="flex-1 h-1.5 bg-[var(--material-control)] rounded-full overflow-hidden">
                <div className="h-full bg-yellow-400" style={{ width: `${pct}%` }} />
              </div>
              <span className="w-6 text-right text-text-muted">{count}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
