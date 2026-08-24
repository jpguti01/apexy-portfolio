import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { detectPrs } from "@/lib/workout-history/detect-prs";
import type { LogsJsonReadonly } from "@/lib/workout-history/types";
import { CompletionDetail } from "../_components/completion-detail";
import { AutoShareTrigger } from "./_components/auto-share-trigger";

interface Props {
  params: Promise<{ completion_id: string }>;
}

const HISTORY_DAYS = 90;
const HISTORY_LIMIT = 200;

export default async function CompletionDetailPage({ params }: Props) {
  const { completion_id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, avatar_url")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) redirect("/login");

  const { data: creator } = await supabase
    .from("creator_profiles")
    .select("handle")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!patient) redirect("/onboarding");

  // Fetch current completion + historical in parallel
  const sinceIso = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const [currentRes, historicalRes] = await Promise.all([
    supabase
      .from("workout_completions")
      .select("id, plan_id, title, started_at, completed_at, duration_min, logs_json, notes")
      .eq("id", completion_id)
      .eq("patient_id", patient.id)
      .maybeSingle(),
    supabase
      .from("workout_completions")
      .select("id, logs_json")
      .eq("patient_id", patient.id)
      .gte("completed_at", sinceIso)
      .order("completed_at", { ascending: false })
      .limit(HISTORY_LIMIT),
  ]);

  const current = currentRes.data;
  if (!current) notFound();

  const logs = (current.logs_json as LogsJsonReadonly | null) ?? {};
  const exerciseKeys = Object.keys(logs);

  // Fetch exercise names (workout_plan_exercises by id)
  const exerciseDisplays: Array<{ exerciseKey: string; exerciseName: string; equipment: string | null }> = [];
  if (exerciseKeys.length > 0) {
    const { data: rows } = await supabase
      .from("workout_plan_exercises")
      .select("id, name, library_id")
      .in("id", exerciseKeys);
    const byId = new Map((rows ?? []).map((r) => [r.id, r]));

    // Equipment vem do exercise_library (se library_id presente)
    const libraryIds = (rows ?? []).map((r) => r.library_id).filter((id): id is string => !!id);
    const libraryMap = new Map<string, { equipment: string | null }>();
    if (libraryIds.length > 0) {
      const { data: libRows } = await supabase
        .from("exercise_library")
        .select("id, equipment")
        .in("id", libraryIds);
      for (const lr of libRows ?? []) libraryMap.set(lr.id, { equipment: lr.equipment });
    }

    for (const key of exerciseKeys) {
      const row = byId.get(key);
      const lib = row?.library_id ? libraryMap.get(row.library_id) ?? null : null;
      exerciseDisplays.push({
        exerciseKey: key,
        exerciseName: row?.name ?? "Exercício",
        equipment: lib?.equipment ?? null,
      });
    }
  }

  const prs = detectPrs({
    currentLogs: logs,
    historicalCompletions: (historicalRes.data ?? []).map((c) => ({
      id: c.id,
      logs_json: (c.logs_json as LogsJsonReadonly | null) ?? null,
    })),
    currentCompletionId: current.id,
  });

  return (
    <div className="md:max-w-2xl md:mx-auto px-4 pt-[env(safe-area-inset-top)] pb-24 space-y-4 bg-app-bg min-h-screen">
      <header className="flex items-center gap-3 pt-4 pb-2">
        <Link
          href="/treino/historico"
          aria-label="Voltar ao histórico"
          className="w-10 h-10 flex items-center justify-center rounded-full bg-surface border border-[var(--color-border)] text-text-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
        </Link>
        <p className="text-sm text-text-muted">Sessão</p>
      </header>

      <CompletionDetail
        completion={{
          id: current.id,
          plan_id: current.plan_id,
          title: current.title ?? "Treino",
          description: (current.notes as string | null) ?? null,
          started_at: current.started_at ?? current.completed_at ?? new Date().toISOString(),
          completed_at: current.completed_at ?? new Date().toISOString(),
          duration_min: current.duration_min,
          logs,
        }}
        exercises={exerciseDisplays}
        prs={prs}
      />

      <AutoShareTrigger
        completionId={current.id}
        patientName={profile.name ?? "Atleta"}
        patientHandle={creator?.handle ?? null}
        patientAvatarUrl={profile.avatar_url ?? null}
        workoutTitle={current.title ?? "Treino"}
      />
    </div>
  );
}
