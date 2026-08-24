import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTodayCompletions } from "@/lib/completions/queries";
import { WorkoutPlans } from "@/components/patient/workout-plans";
import { WorkoutHistory } from "@/components/patient/workout-history";
import { CatalogShortcut } from "@/components/catalog/CatalogShortcut";
import { DesktopRail } from "@/components/patient/desktop-rail";
import { ContextualTutorialHint } from "@/components/academy/contextual-tutorial-hint";
import {
  TodayBlocksCard,
  WeekStripCard,
  RecentCompletionsCard,
  StartWorkoutButton,
} from "./_components/rail";
import { StarterProgramExpired } from "@/components/patient/starter-program-expired";
import { appDay, appDayFromOffset } from "@/lib/date/app-day";
import type { Tier } from "@/lib/tiers";

const DAY_OF_WEEK_KEYS = [
  "dom",
  "seg",
  "ter",
  "qua",
  "qui",
  "sex",
  "sab",
] as const;

export default async function TreinoPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!profile) redirect("/login");

  const { data: patient } = await supabase
    .from("patients")
    .select("id,subscription_tier")
    .eq("profile_id", profile.id)
    .single();

  if (!patient) redirect("/login");

  const todayIso = appDay();
  const [plansResult, completionsResult, starterResult] = await Promise.all([
    supabase
      .from("workout_plans")
      .select(`
        id, title, description, created_at, day_of_week,
        workout_plan_exercises (
          id, name, sets, reps, rest_seconds, notes, sort_order
        )
      `)
      .eq("patient_id", patient.id)
      .order("created_at", { ascending: false }),

    supabase
      .from("workout_completions")
      .select("id, title, plan_id, duration_min, notes, completed_at")
      .eq("patient_id", patient.id)
      .order("completed_at", { ascending: false })
      .limit(20),

    supabase
      .from("starter_plan_activations")
      .select("status,valid_until")
      .eq("patient_id", patient.id)
      .maybeSingle(),
  ]);

  const starterExpired = ((patient.subscription_tier ?? "free") as Tier) === "free"
    && starterResult.data?.status === "ready"
    && starterResult.data.valid_until < todayIso;

  const plans = (starterExpired ? [] : plansResult.data ?? []).map((p) => ({
    ...p,
    day_of_week: p.day_of_week ?? null,
    created_at: p.created_at ?? new Date().toISOString(),
    workout_plan_exercises: (p.workout_plan_exercises ?? []).sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  }));

  const completions = (completionsResult.data ?? []).map((c) => ({
    ...c,
    completed_at: c.completed_at ?? new Date().toISOString(),
  }));

  const { workoutPlanIds } = await getTodayCompletions(supabase, patient.id);

  // ── Rail data ───────────────────────────────────────────
  const todayDow = DAY_OF_WEEK_KEYS[new Date(`${todayIso}T12:00:00`).getDay()];
  const todayPlan = plans.find((p) => p.day_of_week === todayDow) ?? null;
  const completedToday = workoutPlanIds.has(todayPlan?.id ?? "");
  const railBlocks = (todayPlan?.workout_plan_exercises ?? []).map((ex) => ({
    id: ex.id,
    name: ex.name,
    done: completedToday,
  }));

  // Last 4 days strip
  const dayKeys = Array.from({ length: 4 }, (_, idx) => appDayFromOffset(idx - 3));
  const { data: stripCheckins } = await supabase
    .from("daily_checkins")
    .select("date, trained")
    .eq("patient_id", patient.id)
    .in("date", dayKeys);
  const stripMap = new Map((stripCheckins ?? []).map((c) => [c.date, c.trained ?? null]));
  const railStripDays = dayKeys.map((d) => ({ date: d, trained: stripMap.get(d) ?? null }));

  return (
    <div className="lg:grid lg:grid-cols-[1fr_320px] lg:gap-6 lg:max-w-6xl lg:mx-auto px-5 pb-40">
      <div className="max-w-3xl mx-auto lg:mx-0 w-full pt-2 space-y-6">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Treino</h1>
          <p className="text-sm text-text-muted mt-0.5">Seus planos e histórico de treinos</p>
        </div>

        {starterExpired && <StarterProgramExpired />}

        {!starterExpired && <WorkoutPlans
          patientId={patient.id}
          plans={plans}
          completions={completions}
          completedPlanIdsToday={Array.from(workoutPlanIds)}
        />}

        <CatalogShortcut kind="workout" label="Complementar com treino do catálogo" />

        <WorkoutHistory completions={completions} plans={plans} />
      </div>
      <DesktopRail>
        <TodayBlocksCard blocks={railBlocks} />
        <WeekStripCard days={railStripDays} />
        <RecentCompletionsCard items={completions.slice(0, 3)} />
        <StartWorkoutButton />
      </DesktopRail>
      <ContextualTutorialHint routeMatch="/treino" />
    </div>
  );
}
