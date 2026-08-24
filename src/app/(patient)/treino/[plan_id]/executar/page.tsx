import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ExerciseInPlan } from "@/lib/workout-execution/types";
import { PERSONA_SLUGS, type PersonaSlug } from "@/lib/whisper/types";
import { SessionExecutor } from "./_components/session-executor";

interface Props {
  params: Promise<{ plan_id: string }>;
}

export default async function ExecutarPage({ params }: Props) {
  const { plan_id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profileRaw } = await supabase
    .from("profiles")
    .select("id, name, avatar_url, whisper_enabled, whisper_persona_slug")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profileRaw) redirect("/login");
  // Cast porque database.ts ainda não conhece whisper_* (cobertura via whisper-db helper)
  const profile = profileRaw as unknown as {
    id: string;
    name: string | null;
    avatar_url: string | null;
    whisper_enabled?: boolean | null;
    whisper_persona_slug?: string | null;
  };

  // Handle do creator_profiles (opt-in) — opcional, usado no footer do share card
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
  if (!patient) redirect("/login");

  // Último peso conhecido pra estimar calorias na CompletionScreen
  const { data: lastBody } = await supabase
    .from("body_compositions")
    .select("weight_kg")
    .eq("patient_id", patient.id)
    .not("weight_kg", "is", null)
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: plan } = await supabase
    .from("workout_plans")
    .select(`
      id, title, patient_id,
      workout_plan_exercises (
        id, name, sets, reps, rest_seconds, notes, sort_order, library_id
      )
    `)
    .eq("id", plan_id)
    .eq("patient_id", patient.id)
    .maybeSingle();

  if (!plan) notFound();

  const exercisesRaw = (plan.workout_plan_exercises ?? []).sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );

  // Hidratar com library data quando library_id presente
  const libraryIds = exercisesRaw.map((e) => e.library_id).filter((id): id is string => !!id);
  const libraryMap = new Map<string, {
    model_url: string | null;
    animation_clip: string | null;
    animation_status: string | null;
    camera_preset: string | null;
    playback_speed: number | null;
    preview_url: string | null;
    thumbnail_url: string | null;
    image_start_url: string | null;
    image_end_url: string | null;
    media_source: string | null;
    media_review_status: string | null;
    primary_muscles: string[] | null;
    execution_steps: string[] | null;
    common_mistakes: string[] | null;
    breathing_pattern: string | null;
    equipment: string | null;
    muscle_group: string;
  }>();
  if (libraryIds.length > 0) {
    const { data: libRows } = await supabase
      .from("exercise_library")
      .select("id, model_url, animation_clip, animation_status, camera_preset, playback_speed, preview_url, thumbnail_url, image_start_url, image_end_url, media_source, media_review_status, primary_muscles, execution_steps, common_mistakes, breathing_pattern, equipment, muscle_group")
      .in("id", libraryIds);
    for (const r of libRows ?? []) libraryMap.set(r.id, r);
  }

  const exercises: ExerciseInPlan[] = exercisesRaw.map((e) => {
    const lib = e.library_id ? libraryMap.get(e.library_id) : null;
    return {
      id: e.id,
      name: e.name,
      library_id: e.library_id,
      default_sets: e.sets ?? 3,
      default_reps: e.reps,
      default_rest_seconds: e.rest_seconds ?? 60,
      notes: e.notes,
      model_url: lib?.model_url ?? null,
      animation_clip: lib?.animation_clip ?? null,
      animation_status: lib?.animation_status ?? null,
      camera_preset: lib?.camera_preset ?? null,
      playback_speed: lib?.playback_speed ?? null,
      preview_url: lib?.preview_url ?? null,
      thumbnail_url: lib?.thumbnail_url ?? null,
      image_start_url: lib?.image_start_url ?? null,
      image_end_url: lib?.image_end_url ?? null,
      media_source: lib?.media_source ?? null,
      media_review_status: lib?.media_review_status ?? null,
      primary_muscles: lib?.primary_muscles ?? null,
      execution_steps: lib?.execution_steps ?? null,
      common_mistakes: lib?.common_mistakes ?? null,
      breathing_pattern: lib?.breathing_pattern ?? null,
      equipment: lib?.equipment ?? null,
      muscle_group: lib?.muscle_group ?? "geral",
    };
  });

  if (exercises.length === 0) {
    return (
      <div className="fixed inset-0 bg-[#1a1a1f] flex flex-col items-center justify-center px-6 text-center">
        <h1 className="text-lg font-semibold text-text-primary mb-2">Plano sem exercícios</h1>
        <p className="text-sm text-text-muted">Esse plano ainda não tem exercícios cadastrados.</p>
      </div>
    );
  }

  const whisperEnabled = profile.whisper_enabled ?? false;
  const rawPersona = profile.whisper_persona_slug ?? "apex";
  const whisperPersonaSlug: PersonaSlug = PERSONA_SLUGS.includes(rawPersona as PersonaSlug)
    ? (rawPersona as PersonaSlug)
    : "apex";

  return (
    <SessionExecutor
      planId={plan.id}
      workoutTitle={plan.title ?? "Treino"}
      patientName={profile.name ?? "Atleta"}
      patientHandle={creator?.handle ?? null}
      patientAvatarUrl={profile.avatar_url ?? null}
      patientWeightKg={lastBody?.weight_kg ?? null}
      exercises={exercises}
      whisperEnabled={whisperEnabled}
      whisperPersonaSlug={whisperPersonaSlug}
    />
  );
}
