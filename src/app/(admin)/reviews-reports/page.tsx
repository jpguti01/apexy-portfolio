import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { ReviewReportRow, type ReviewReportItem } from "@/components/admin/review-report-row";
import { getDemoIds } from "@/lib/admin/demo-filter";

export const dynamic = "force-dynamic";

type Search = Promise<{ status?: string }>;

const STATUS_OPTIONS = ["pending", "dismissed", "accepted"] as const;
type StatusOpt = typeof STATUS_OPTIONS[number];

export default async function ReviewReportsPage({ searchParams }: { searchParams: Search }) {
  await requirePortal("admin");
  const { status: statusRaw } = await searchParams;
  const status: StatusOpt = (STATUS_OPTIONS as readonly string[]).includes(statusRaw ?? "")
    ? (statusRaw as StatusOpt)
    : "pending";

  const admin = createAdminClient();
  const demo = await getDemoIds(admin);
  const demoDoctorSet = new Set(demo.doctorIds);

  const { data: rows } = await admin
    .from("doctor_review_reports")
    .select(`
      id, reason, status, created_at,
      review:doctor_reviews (
        id, stars, comment, display_name, created_at, doctor_id,
        doctor:doctors ( profile:profiles!doctors_profile_id_fkey ( name ) )
      )
    `)
    .eq("status", status)
    .order("created_at", { ascending: false });

  // Filtra reports de doctors demo (volume baixo, JS post-hoc)
  const filteredRows = (rows ?? []).filter((r) => {
    const review = Array.isArray(r.review) ? r.review[0] : r.review;
    const docId = (review as { doctor_id?: string } | null)?.doctor_id;
    return !docId || !demoDoctorSet.has(docId);
  });

  type Row = {
    id: string; reason: string; status: string; created_at: string;
    review: {
      id: string; stars: number; comment: string | null; display_name: string; created_at: string;
      doctor: { profile: { name: string } | { name: string }[] | null } | { profile: { name: string } | { name: string }[] | null }[] | null;
    } | { id: string; stars: number; comment: string | null; display_name: string; created_at: string; doctor: unknown }[] | null;
  };

  const reports: ReviewReportItem[] = (filteredRows as unknown as Row[]).map((r) => {
    const review = Array.isArray(r.review) ? r.review[0] : r.review;
    const docWrap = review && (Array.isArray(review.doctor) ? review.doctor[0] : review.doctor) as
      { profile: { name: string } | { name: string }[] | null } | null;
    const docProfile = docWrap?.profile && (Array.isArray(docWrap.profile) ? docWrap.profile[0] : docWrap.profile);
    return {
      id: r.id,
      reason: r.reason,
      status: r.status,
      created_at: r.created_at,
      reviewId: review?.id ?? "",
      reviewDisplayName: review?.display_name ?? "—",
      reviewStars: review?.stars ?? 0,
      reviewComment: review?.comment ?? null,
      reviewCreatedAt: review?.created_at ?? r.created_at,
      doctorName: docProfile?.name ?? "—",
    };
  });

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="font-syne text-2xl font-extrabold text-text-primary">Reports de avaliações</h1>
        <p className="text-sm text-text-muted mt-1">{reports.length} report{reports.length === 1 ? "" : "s"} {status}</p>
      </div>

      <nav className="flex gap-2">
        {STATUS_OPTIONS.map((s) => (
          <Link
            key={s}
            href={`?status=${s}`}
            className={`px-3 py-1 rounded-full text-xs ${
              status === s
                ? "bg-brand-primary/15 border border-brand-primary/40 text-brand-primary"
                : "bg-white/[0.04] border border-white/[0.06] text-text-muted hover:bg-white/[0.06]"
            }`}
          >
            {s === "pending" ? "Pendentes" : s === "dismissed" ? "Mantidos" : "Escondidos"}
          </Link>
        ))}
      </nav>

      {reports.length === 0 ? (
        <p className="text-sm text-text-muted">Nenhum report nesse status.</p>
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => (
            <li key={r.id}>
              <ReviewReportRow report={r} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
