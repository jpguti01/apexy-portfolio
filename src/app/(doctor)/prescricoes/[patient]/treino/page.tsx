import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { getAllowedPrescriptionTabs } from '@/lib/doctor/prescription-access';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { getCurrentDoctorTier } from '@/lib/tiers';
import {
  BuilderShell,
  type DayKey,
  DAYS_PT_KEYS,
  type EditablePlan,
} from '@/components/doctor/workout-builder/builder-shell';

interface Props {
  params: Promise<{ patient: string }>;
}

type PlanRow = {
  id: string;
  title: string;
  description: string | null;
  day_of_week: string | null;
  source: string;
  created_at: string | null;
};

type ExerciseRow = {
  id: string;
  plan_id: string;
  name: string;
  sets: number | null;
  reps: string | null;
  rest_seconds: number | null;
  notes: string | null;
  sort_order: number;
  library_id: string | null;
};

export default async function WorkoutBuilderPage({ params }: Props) {
  const { patient: patientId } = await params;
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, specialty')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (!getAllowedPrescriptionTabs(doctor?.specialty ?? null).includes('workout')) {
    redirect('/dashboard');
  }

  const mediaEnabled = await isFeatureEnabled(supabase, 'exercises_media_enabled', profile.id);
  const smartBuilderEnabled = await isFeatureEnabled(supabase, 'exercises_smart_builder_enabled', profile.id);
  const doctorTier = await getCurrentDoctorTier(supabase);

  const [patientRes, plansRes, libraryRes] = await Promise.all([
    supabase
      .from('patients')
      .select('id, contraindications, profiles!patients_profile_id_fkey(name)')
      .eq('id', patientId)
      .maybeSingle(),
    supabase
      .from('workout_plans')
      .select('id, title, description, day_of_week, source, created_at')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false }),
    supabase
      .from('exercise_library')
      .select('id, name, muscle_group, equipment, default_sets, default_reps, default_rest_seconds, preview_url, thumbnail_url, image_start_url, image_end_url, media_source, media_review_status, required_tier, contraindications')
      .order('name', { ascending: true }),
  ]);

  if (!patientRes.data) notFound();

  const plans = (plansRes.data ?? []) as PlanRow[];
  const planIds = plans.map((p) => p.id);
  let exercisesByPlan: Record<string, ExerciseRow[]> = {};
  if (planIds.length > 0) {
    const { data: ex } = await supabase
      .from('workout_plan_exercises')
      .select('id, plan_id, name, sets, reps, rest_seconds, notes, sort_order, library_id')
      .in('plan_id', planIds)
      .order('sort_order', { ascending: true });
    exercisesByPlan = ((ex ?? []) as ExerciseRow[]).reduce<Record<string, ExerciseRow[]>>(
      (acc, e) => {
        (acc[e.plan_id] = acc[e.plan_id] ?? []).push(e);
        return acc;
      },
      {},
    );
  }

  const profilesData = patientRes.data.profiles;
  const patientProfile = Array.isArray(profilesData) ? profilesData[0] : profilesData;
  const patientName =
    patientProfile && typeof patientProfile === 'object' && 'name' in patientProfile
      ? ((patientProfile as { name: string | null }).name ?? '—')
      : '—';
  const patientContraindications = (patientRes.data as { contraindications?: string[] | null }).contraindications ?? [];

  return (
    <BuilderShell
      patientId={patientId}
      patientName={patientName}
      doctorProfileId={profile.id}
      initialPlansByDay={mapPlansByDay(plans, exercisesByPlan)}
      library={libraryRes.data ?? []}
      mediaEnabled={mediaEnabled}
      doctorTier={doctorTier}
      smartBuilderEnabled={smartBuilderEnabled}
      patientContraindications={patientContraindications}
    />
  );
}

function mapPlansByDay(
  plans: PlanRow[],
  exercisesByPlan: Record<string, ExerciseRow[]>,
): Record<DayKey, EditablePlan> {
  const out = Object.fromEntries(
    DAYS_PT_KEYS.map((k) => [k, null as EditablePlan]),
  ) as Record<DayKey, EditablePlan>;
  for (const p of plans) {
    const dk = p.day_of_week as DayKey | null;
    if (!dk || !DAYS_PT_KEYS.includes(dk)) continue;
    if (out[dk]) continue;
    const list = (exercisesByPlan[p.id] ?? []).map((e) => ({
      id: e.id,
      name: e.name,
      sets: e.sets,
      reps: e.reps,
      rest_seconds: e.rest_seconds,
      notes: e.notes,
      library_id: e.library_id,
    }));
    out[dk] = {
      id: p.id,
      title: p.title,
      description: p.description,
      exercises: list,
    };
  }
  return out;
}
