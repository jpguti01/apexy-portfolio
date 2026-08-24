import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getDoctorReviewSummary, type DoctorReviewSummary } from "@/lib/marketplace/reviews";
import { computeLevel, type CompletenessInput, type ComputeLevelResult } from "@/lib/rewards/completion-criteria";

export interface MarketplaceDashboardStats {
  views30d: number;
  views7d: number;
  appointmentsConfirmed30d: number;
  conversionRate: number | null;
  reviewSummary: DoctorReviewSummary | null;
  completeness: ComputeLevelResult;
}

export async function getMarketplaceDashboardStats(
  sb: SupabaseClient<Database>,
  doctorId: string,
  completenessInput: CompletenessInput,
): Promise<MarketplaceDashboardStats> {
  const cutoff30 = new Date(Date.now() - 30 * 86400_000).toISOString();
  const cutoff7 = new Date(Date.now() - 7 * 86400_000).toISOString();

  const [v30, v7, appts, reviewSummary] = await Promise.all([
    sb.from("doctor_profile_views").select("id", { count: "exact", head: true })
      .eq("doctor_id", doctorId).gte("viewed_at", cutoff30),
    sb.from("doctor_profile_views").select("id", { count: "exact", head: true })
      .eq("doctor_id", doctorId).gte("viewed_at", cutoff7),
    sb.from("appointments").select("id", { count: "exact", head: true })
      .eq("doctor_id", doctorId).eq("status", "confirmed").gte("created_at", cutoff30),
    getDoctorReviewSummary(sb, doctorId),
  ]);

  const views30d = v30.count ?? 0;
  const views7d = v7.count ?? 0;
  const appointmentsConfirmed30d = appts.count ?? 0;
  const conversionRate = views30d > 0
    ? Math.round((appointmentsConfirmed30d / views30d) * 1000) / 10
    : null;

  const completeness = computeLevel(completenessInput);

  return {
    views30d, views7d, appointmentsConfirmed30d, conversionRate,
    reviewSummary, completeness,
  };
}
