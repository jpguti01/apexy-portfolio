import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { computeHistoryStats } from "@/lib/workout-history/compute-history-stats";
import type { HistoryCompletion, LogsJsonReadonly } from "@/lib/workout-history/types";
import { HistoryStatsPill } from "./_components/history-stats-pill";
import { HistoryList } from "./_components/history-list";

const PAGE_LIMIT = 30;

function sumVolume(logs: LogsJsonReadonly | null): number {
  if (!logs) return 0;
  let total = 0;
  for (const k in logs) {
    for (const s of logs[k]) total += (s.weightKg ?? 0) * (s.reps ?? 0);
  }
  return Math.round(total);
}

function exerciseCount(logs: LogsJsonReadonly | null): number {
  if (!logs) return 0;
  return Object.keys(logs).length;
}

function startOfWeekMon(d: Date): Date {
  const dow = d.getDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + diff, 0, 0, 0, 0);
}

export default async function HistoricoPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) redirect("/login");

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!patient) redirect("/onboarding");

  const today = new Date();
  const weekStart = startOfWeekMon(today).toISOString();

  // Fetch initial 30 + weekly completions in parallel
  const [initialRes, weekRes] = await Promise.all([
    supabase
      .from("workout_completions")
      .select("id, plan_id, title, started_at, completed_at, duration_min, logs_json, notes")
      .eq("patient_id", patient.id)
      .order("completed_at", { ascending: false })
      .range(0, PAGE_LIMIT),
    supabase
      .from("workout_completions")
      .select("completed_at, logs_json")
      .eq("patient_id", patient.id)
      .gte("completed_at", weekStart)
      .order("completed_at", { ascending: false }),
  ]);

  const initialRows = initialRes.data ?? [];
  const hasMore = initialRows.length > PAGE_LIMIT;
  const initialItems: HistoryCompletion[] = initialRows.slice(0, PAGE_LIMIT).map((r) => {
    const logs = (r.logs_json as LogsJsonReadonly | null) ?? null;
    return {
      id: r.id,
      plan_id: r.plan_id,
      title: r.title ?? "Treino",
      description: (r.notes as string | null) ?? null,
      started_at: r.started_at ?? r.completed_at ?? new Date().toISOString(),
      completed_at: r.completed_at ?? new Date().toISOString(),
      duration_min: r.duration_min,
      totalVolumeKg: sumVolume(logs),
      exerciseCount: exerciseCount(logs),
    };
  });

  const stats = computeHistoryStats({
    completions: (weekRes.data ?? []).map((c) => ({
      completed_at: c.completed_at ?? new Date(0).toISOString(),
      logs_json: (c.logs_json as LogsJsonReadonly | null) ?? null,
    })),
    today,
  });

  return (
    <div className="md:max-w-2xl md:mx-auto px-4 pt-[env(safe-area-inset-top)] pb-24 space-y-4 bg-app-bg min-h-screen">
      <header className="flex items-center gap-3 pt-4 pb-2">
        <Link
          href="/treino"
          aria-label="Voltar"
          className="w-10 h-10 flex items-center justify-center rounded-full bg-surface border border-[var(--color-border)] text-text-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
        </Link>
        <h1 className="font-syne text-xl font-semibold text-text-primary">
          Histórico de treinos
        </h1>
      </header>

      <HistoryStatsPill stats={stats} />
      <HistoryList initialItems={initialItems} initialHasMore={hasMore} />
    </div>
  );
}
