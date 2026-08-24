import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { PrescriptionsManager } from "@/components/doctor/prescriptions/prescriptions-manager";
import { getAllowedPrescriptionTabs } from "@/lib/doctor/prescription-access";
import { getRecentFoodNamesByDoctor } from "@/lib/food-library/recent-foods";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { getCurrentDoctorTier } from "@/lib/tiers";
import type { PlanCardData } from "@/components/doctor/prescriptions/plan-card";

interface Props {
  searchParams: Promise<{ patient?: string; tab?: string }>;
}

export default async function PrescricoesPage({ searchParams }: Props) {
  const { patient: preselectedPatient, tab } = await searchParams;
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const allowedTabs = getAllowedPrescriptionTabs(doctor?.specialty ?? null);

  if (allowedTabs.length === 0) redirect("/dashboard");

  const requestedTab = tab === "treino" || tab === "workout" ? "workout" : "nutrition";
  const activeTab = allowedTabs.includes(requestedTab) ? requestedTab : allowedTabs[0];

  const doctorId = doctor?.id ?? null;
  const doctorProfileId = profile.id;

  const mediaEnabled = await isFeatureEnabled(supabase, "exercises_media_enabled", profile.id);
  const smartBuilderEnabled = await isFeatureEnabled(supabase, "exercises_smart_builder_enabled", profile.id);
  const doctorTier = await getCurrentDoctorTier(supabase);

  const patientsQuery = doctorId
    ? supabase
        .from("patients")
        .select(`id, profiles!patients_profile_id_fkey (name, avatar_url)`)
        .eq("assigned_doctor_id", doctorId)
        .order("created_at", { ascending: false })
    : supabase.from("patients").select(`id, profiles!patients_profile_id_fkey (name, avatar_url)`);

  const [{ data: patients }, { data: nutritionRaw }, { data: workoutRaw }, recentFoodNames] = await Promise.all([
    patientsQuery,
    doctorId && allowedTabs.includes("nutrition")
      ? supabase
          .from("nutrition_plans")
          .select(
            `id, title, valid_from, valid_until, updated_at, created_at, source, day_targets_json, patients!nutrition_plans_patient_id_fkey (profiles!patients_profile_id_fkey (name, avatar_url)), nutrition_plan_meals (id)`,
          )
          .eq("doctor_id", doctorId)
          .order("updated_at", { ascending: false })
      : Promise.resolve({ data: [] as never[] }),
    doctorId && allowedTabs.includes("workout")
      ? supabase
          .from("workout_plans")
          .select(
            `id, title, source, created_at, patients!workout_plans_patient_id_fkey (profiles!patients_profile_id_fkey (name, avatar_url)), workout_plan_exercises (id)`,
          )
          .eq("created_by", doctorProfileId)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as never[] }),
    doctorId && allowedTabs.includes("nutrition")
      ? getRecentFoodNamesByDoctor(supabase, doctorId, 60, 30)
      : Promise.resolve([] as string[]),
  ]);

  function extractPatientProfile(pdata: unknown): { name: string; avatarUrl: string | null } {
    const p = Array.isArray(pdata) ? pdata[0] : pdata;
    const prof = p
      ? Array.isArray((p as { profiles: unknown }).profiles)
        ? (p as { profiles: { name?: string | null; avatar_url?: string | null }[] }).profiles[0]
        : (p as { profiles: { name?: string | null; avatar_url?: string | null } | null }).profiles
      : null;

    return {
      name: prof?.name ?? "-",
      avatarUrl: prof?.avatar_url ?? null,
    };
  }

  function extractTargets(value: unknown): PlanCardData["targets"] {
    if (!value || typeof value !== "object") return null;

    const raw = value as Record<string, unknown>;
    const readNumber = (key: string) => {
      const parsed = Number(raw[key]);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    };

    const kcal = readNumber("kcal");
    const protein = readNumber("protein_g");
    const carbs = readNumber("carbs_g") ?? readNumber("carb_g");
    const fat = readNumber("fat_g");

    if (!kcal && !protein && !carbs && !fat) return null;

    return {
      kcal,
      protein_g: protein,
      carbs_g: carbs,
      fat_g: fat,
    };
  }

  const nutritionPlans: PlanCardData[] = (nutritionRaw ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    patientName: extractPatientProfile(p.patients).name,
    patientAvatarUrl: extractPatientProfile(p.patients).avatarUrl,
    createdAt: p.created_at ?? p.updated_at ?? new Date().toISOString(),
    validFrom: p.valid_from,
    validUntil: p.valid_until,
    itemsCount: (p.nutrition_plan_meals as Array<unknown> | null)?.length ?? 0,
    itemsLabel: "refeições",
    source: p.source,
    targets: extractTargets(p.day_targets_json),
  }));

  const workoutPlans: PlanCardData[] = (workoutRaw ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    patientName: extractPatientProfile(p.patients).name,
    patientAvatarUrl: extractPatientProfile(p.patients).avatarUrl,
    createdAt: p.created_at ?? new Date().toISOString(),
    validFrom: null,
    validUntil: null,
    itemsCount: (p.workout_plan_exercises as Array<unknown> | null)?.length ?? 0,
    itemsLabel: "exercícios",
    source: p.source,
  }));

  return (
    <div data-design="2.0" className="mx-auto max-w-6xl">
      <PrescriptionsManager
        tab={activeTab}
        allowedTabs={allowedTabs}
        specialty={doctor?.specialty ?? null}
        doctorId={doctorId}
        doctorProfileId={doctorProfileId}
        patients={patients ?? []}
        preselectedPatient={preselectedPatient}
        nutritionPlans={nutritionPlans}
        workoutPlans={workoutPlans}
        recentFoodNames={recentFoodNames}
        mediaEnabled={mediaEnabled}
        doctorTier={doctorTier}
        smartBuilderEnabled={smartBuilderEnabled}
      />
    </div>
  );
}
