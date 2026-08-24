import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { HistoryCompletion, LogsJsonReadonly } from "@/lib/workout-history/types";

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 30;

function sumVolume(logs: LogsJsonReadonly | null): number {
  if (!logs) return 0;
  let total = 0;
  for (const k in logs) {
    for (const s of logs[k]) {
      total += (s.weightKg ?? 0) * (s.reps ?? 0);
    }
  }
  return Math.round(total);
}

function exerciseCount(logs: LogsJsonReadonly | null): number {
  if (!logs) return 0;
  return Object.keys(logs).length;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const offsetStr = url.searchParams.get("offset") ?? "0";
  const limitStr = url.searchParams.get("limit") ?? String(DEFAULT_LIMIT);

  const offset = Math.max(0, parseInt(offsetStr, 10) || 0);
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(limitStr, 10) || DEFAULT_LIMIT));

  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 401 });

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!patient) return NextResponse.json({ error: "Patient not found" }, { status: 401 });

  // Fetch limit+1 pra detectar hasMore
  const { data, error } = await supabase
    .from("workout_completions")
    .select("id, plan_id, title, started_at, completed_at, duration_min, logs_json, notes")
    .eq("patient_id", patient.id)
    .order("completed_at", { ascending: false })
    .range(offset, offset + limit);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const items: HistoryCompletion[] = rows.slice(0, limit).map((r) => {
    const logs = (r.logs_json as LogsJsonReadonly | null) ?? null;
    const completedAt = r.completed_at ?? new Date().toISOString();
    return {
      id: r.id,
      plan_id: r.plan_id,
      title: r.title ?? "Treino",
      description: (r.notes as string | null) ?? null,
      started_at: r.started_at ?? completedAt,
      completed_at: completedAt,
      duration_min: r.duration_min,
      totalVolumeKg: sumVolume(logs),
      exerciseCount: exerciseCount(logs),
    };
  });

  return NextResponse.json({ items, hasMore });
}
