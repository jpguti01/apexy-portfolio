import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { computeRetentionMetrics, type RetentionMemberRow } from "@/lib/gym/retention";
import { isAuthorizedCronRequest } from "@/lib/security/cron-auth";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const { data: gyms, error: gErr } = await supabase
    .from("gyms")
    .select("id")
    .eq("status", "active");
  if (gErr) {
    return NextResponse.json({ error: gErr.message }, { status: 500 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const results: Array<{ gymId: string; ok: boolean; error?: string }> = [];

  for (const gym of gyms ?? []) {
    try {
      const { data: members, error: mErr } = await supabase
        .from("gym_members")
        .select("id, status, last_seen_at, joined_at")
        .eq("gym_id", gym.id);
      if (mErr) throw new Error(mErr.message);

      const metrics = computeRetentionMetrics((members ?? []) as RetentionMemberRow[]);

      const { error: upErr } = await supabase
        .from("gym_retention_snapshots")
        .upsert(
          {
            gym_id: gym.id,
            snapshot_date: today,
            total_members: metrics.totalMembers,
            app_installed_count: metrics.appInstalledCount,
            app_active_count: metrics.appActiveCount,
            adoption_rate_pct: metrics.adoptionRatePct,
            weekly_active_rate_pct: metrics.weeklyActiveRatePct,
            app_active_churn_pct: metrics.appActiveChurnPct,
            app_inactive_churn_pct: metrics.appInactiveChurnPct,
            churn_diff_pct: metrics.churnDiffPct,
            computed_at: metrics.computedAt,
          },
          { onConflict: "gym_id,snapshot_date" },
        );
      if (upErr) throw new Error(upErr.message);

      results.push({ gymId: gym.id, ok: true });
    } catch (err) {
      results.push({
        gymId: gym.id,
        ok: false,
        error: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  return NextResponse.json({ processed: results.length, results });
}
