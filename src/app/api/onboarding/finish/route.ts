import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { trackEvent } from '@/lib/analytics';
import { logTierChange, type Tier } from '@/lib/tiers';
import { earnTokensWithClient } from '@/lib/tokens';
import { buildStarterPlan, type StarterPlanBundle, type StarterPlanInput } from '@/lib/starter-plan/engine';
import { inferLevelFromActivity, STARTER_ENGINE_VERSION } from '@/lib/starter-plan/levels';
import {
  hasBlockingClinicalConditions,
  getBlockingConditions,
} from '@/lib/onboarding/clinical-conditions';
import type { FoodItemT } from '@/lib/nutrition/ai-schema';
import type { Json } from '@/types/database';

export const runtime = 'nodejs';
export const maxDuration = 60;

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;
type AdminClient = ReturnType<typeof createAdminClient>;

interface StarterPatient {
  id: string;
  subscription_tier: string | null;
  subscription_started_at: string | null;
  sex: string | null;
  birth_date: string | null;
  height_cm: number | null;
  current_weight_kg: number | null;
  nutrition_goal: string | null;
  dietary_restrictions: string[];
  activity_level: string | null;
  body_focus_regions: string[];
  body_focus_priorities: Record<string, 'primary' | 'secondary'>;
  starter_training_level: number | null;
  starter_nutrition_level: number | null;
  training_days_per_week: number | null;
  training_environment: string | null;
  starter_plan_whatsapp_opt_in: boolean;
}

interface StarterActivation {
  id: string;
  status: string;
  whatsapp_status: string;
  nutrition_plan_id: string | null;
  workout_plan_ids: string[];
  valid_until: string;
  updated_at: string;
}

interface AccessOnlyActivation {
  activation: StarterActivation | null;
  exposedStatus: 'ready' | 'blocked' | 'deferred';
  clinicalBlock: boolean;
  conditions: Array<{ value: string; label: string }>;
}

const PATIENT_SELECT = [
  'id', 'subscription_tier', 'subscription_started_at', 'sex', 'birth_date',
  'height_cm', 'current_weight_kg', 'nutrition_goal', 'dietary_restrictions',
  'activity_level', 'body_focus_regions', 'body_focus_priorities', 'starter_training_level',
  'starter_nutrition_level', 'training_days_per_week', 'training_environment',
  'starter_plan_whatsapp_opt_in',
].join(',');

function parseQuantity(qty: string): { quantity: number; unit: string; weight_g: number } {
  const match = qty.match(/([\d.,]+)\s*([^\d\s]+)?/);
  const quantity = match ? Number(match[1].replace(',', '.')) : 0;
  const unit = match?.[2] ?? 'porção';
  return {
    quantity: Number.isFinite(quantity) ? quantity : 0,
    unit,
    weight_g: unit.toLowerCase() === 'g' && Number.isFinite(quantity) ? quantity : 0,
  };
}

function toStoredFood(food: FoodItemT) {
  const parsed = parseQuantity(food.qty);
  return {
    name: food.name,
    quantity: parsed.quantity,
    unit: parsed.unit,
    weight_g: parsed.weight_g,
    protein_g: food.p,
    fat_g: food.f,
    carbs_g: food.c,
    calories: food.kcal,
    substitutes: [],
  };
}

async function persistNutritionPlan(
  supabase: SupabaseClient | AdminClient,
  patientId: string,
  bundle: StarterPlanBundle,
  patient: StarterPatient,
): Promise<string> {
  const { data: plan, error: planError } = await supabase
    .from('nutrition_plans')
    .insert({
      patient_id: patientId,
      title: `Plano inicial Apexy · Nível ${bundle.nutritionLevel} ${bundle.nutritionLevelName}`,
      valid_from: bundle.validFrom,
      valid_until: bundle.validUntil,
      source: 'template_cached',
      generated_at: new Date().toISOString(),
      ai_prompt_version: bundle.engineVersion,
      ai_generation_params: {
        engine: bundle.engineVersion,
        nutrition_level: bundle.nutritionLevel,
        validity_days: 30,
        external_model_call: false,
        template_family: templateFamilyForGoal(bundle),
        nutrition_goal: patient.nutrition_goal ?? 'maintenance',
        training_environment: patient.training_environment ?? 'bodyweight',
        training_days_per_week: patient.training_days_per_week ?? bundle.workout.weekly_split.length,
      } as Json,
      day_targets_json: {
        normal: bundle.targets,
        treino: bundle.targets,
        muay_thai: bundle.targets,
      } as unknown as Json,
      alerts_json: bundle.nutrition.warnings.map((warning) => ({
        type: 'info',
        title: 'Plano inicial Apexy',
        body: warning,
      })) as unknown as Json,
    })
    .select('id')
    .single();
  if (planError || !plan) throw new Error(`nutrition_plan_insert:${planError?.message ?? 'no_row'}`);

  const firstDay = bundle.nutrition.days[0];
  const meals = firstDay.meals.map((meal, index) => ({
    plan_id: plan.id,
    meal_type: meal.type,
    time: meal.time,
    foods_json: meal.options[0].foods.map(toStoredFood) as unknown as Json,
    sort_order: index,
  }));
  const { error: mealsError } = await supabase.from('nutrition_plan_meals').insert(meals);
  if (mealsError) {
    await supabase.from('nutrition_plans').delete().eq('id', plan.id);
    throw new Error(`nutrition_meals_insert:${mealsError.message}`);
  }
  return plan.id;
}

async function persistWorkoutPlans(
  supabase: SupabaseClient | AdminClient,
  patientId: string,
  profileId: string,
  bundle: StarterPlanBundle,
): Promise<string[]> {
  const createdIds: string[] = [];
  const schedules: Record<number, string[]> = {
    2: ['seg', 'qui'],
    3: ['seg', 'qua', 'sex'],
    4: ['seg', 'ter', 'qui', 'sex'],
    5: ['seg', 'ter', 'qua', 'qui', 'sex'],
  };
  const weekdays = schedules[bundle.workout.weekly_split.length] ?? schedules[3];
  try {
    for (const [dayIndex, day] of bundle.workout.weekly_split.entries()) {
      const { data: plan, error: planError } = await supabase
        .from('workout_plans')
        .insert({
          patient_id: patientId,
          created_by: profileId,
          title: `${day.day_label} · ${day.title}`,
          description: [
            `Plano inicial Apexy · Nível ${bundle.trainingLevel} ${bundle.trainingLevelName}.`,
            `Válido até ${bundle.validUntil}. Duração estimada: ${day.estimated_duration_min} min.`,
          ].join(' '),
          day_of_week: weekdays[dayIndex] ?? null,
          source: 'template_cached',
        })
        .select('id')
        .single();
      if (planError || !plan) throw new Error(`workout_plan_insert:${planError?.message ?? 'no_row'}`);
      createdIds.push(plan.id);

      const exercises = day.exercises.map((exercise, index) => ({
        plan_id: plan.id,
        name: exercise.name,
        sets: exercise.sets,
        reps: exercise.reps,
        rest_seconds: exercise.rest_seconds,
        notes: exercise.notes ?? null,
        sort_order: index,
      }));
      const { error: exercisesError } = await supabase.from('workout_plan_exercises').insert(exercises);
      if (exercisesError) throw new Error(`workout_exercises_insert:${exercisesError.message}`);
    }
    return createdIds;
  } catch (error) {
    if (createdIds.length > 0) await supabase.from('workout_plans').delete().in('id', createdIds);
    throw error;
  }
}

function fallbackBirthDate(): string {
  const year = new Date().getFullYear() - 30;
  return `${year}-01-01`;
}

function starterWindow(base = new Date()): { validFrom: string; validUntil: string } {
  const from = new Date(base);
  const until = new Date(base);
  until.setDate(until.getDate() + 29);
  return {
    validFrom: from.toISOString().slice(0, 10),
    validUntil: until.toISOString().slice(0, 10),
  };
}

function safeStarterLevel(value: number | null | undefined, fallback = 1): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(5, Math.max(1, Math.round(value)));
}

function templateFamilyForGoal(bundle: StarterPlanBundle): string {
  const kcal = Math.max(bundle.targets.kcal, 1);
  const proteinRatio = (bundle.targets.protein_g * 4) / kcal;
  const carbRatio = (bundle.targets.carbs_g * 4) / kcal;
  if (proteinRatio >= 0.28) return 'performance_high_protein';
  if (carbRatio <= 0.38) return 'cutting_controlled';
  return 'balanced_foundation';
}

function buildTemplateStarterPlan(
  profileName: string,
  patient: StarterPatient,
): { bundle: StarterPlanBundle; usedFallback: boolean } {
  const missing: string[] = [];
  const restrictions = patient.dietary_restrictions ?? [];
  const fallbackLevel = inferLevelFromActivity(patient.activity_level);

  if (!patient.birth_date) missing.push('idade');
  if (!patient.height_cm) missing.push('altura');
  if (!patient.current_weight_kg) missing.push('peso');

  const input: StarterPlanInput = {
    patientName: profileName,
    sex: patient.sex,
    birthDate: patient.birth_date ?? fallbackBirthDate(),
    heightCm: patient.height_cm ?? 170,
    weightKg: patient.current_weight_kg ?? 75,
    activityLevel: patient.activity_level,
    nutritionGoal: patient.nutrition_goal,
    restrictions,
    bodyFocusRegions: patient.body_focus_regions ?? [],
    bodyFocusPriorities: patient.body_focus_priorities ?? {},
    trainingLevel: patient.starter_training_level ?? fallbackLevel,
    nutritionLevel: patient.starter_nutrition_level ?? fallbackLevel,
    trainingDaysPerWeek: patient.training_days_per_week,
    trainingEnvironment: patient.training_environment,
  };

  try {
    const bundle = buildStarterPlan(input);
    if (missing.length > 0) {
      bundle.nutrition.warnings.unshift(
        `Alguns dados ficaram incompletos (${missing.join(', ')}). A Apexy liberou um modelo base seguro para testar o app e revisar depois.`,
      );
    }
    return { bundle, usedFallback: missing.length > 0 };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message === 'starter_profile_underage') throw error;

    const bundle = buildStarterPlan({
      patientName: profileName,
      sex: patient.sex ?? 'unspecified',
      birthDate: fallbackBirthDate(),
      heightCm: 170,
      weightKg: 75,
      activityLevel: patient.activity_level ?? 'light',
      nutritionGoal: patient.nutrition_goal ?? 'maintenance',
      restrictions,
      bodyFocusRegions: patient.body_focus_regions ?? [],
      bodyFocusPriorities: patient.body_focus_priorities ?? {},
      trainingLevel: patient.starter_training_level ?? 2,
      nutritionLevel: patient.starter_nutrition_level ?? 2,
      trainingDaysPerWeek: patient.training_days_per_week ?? 3,
      trainingEnvironment: patient.training_environment ?? 'bodyweight',
    });
    bundle.nutrition.warnings.unshift(
      'A Apexy liberou um plano demonstrativo pre-moldado porque alguns dados do onboarding nao chegaram completos. Atualize seu perfil para recalibrar.',
    );
    return { bundle, usedFallback: true };
  }
}

async function existingActivation(supabase: SupabaseClient | AdminClient, patientId: string): Promise<StarterActivation | null> {
  const { data } = await supabase
    .from('starter_plan_activations')
    .select('id,status,whatsapp_status,nutrition_plan_id,workout_plan_ids,valid_until,updated_at')
    .eq('patient_id', patientId)
    .maybeSingle();
  return data as StarterActivation | null;
}

function activationResponse(patientId: string, activation: StarterActivation, status = 200) {
  return NextResponse.json({
    ok: true,
    patient_id: patientId,
    can_enter_app: true,
    plan_status: activation.status,
    whatsapp_status: activation.whatsapp_status,
    valid_until: activation.valid_until,
    nutrition_plan_id: activation.nutrition_plan_id,
    workout_plan_ids: activation.workout_plan_ids,
  }, { status });
}

async function readFinishBody(request: NextRequest): Promise<{ access_only: boolean }> {
  try {
    const body = await request.json();
    return {
      access_only: typeof body === 'object' && body !== null && (body as { access_only?: unknown }).access_only === true,
    };
  } catch {
    return { access_only: false };
  }
}

async function ensureAccessOnlyActivation(
  admin: AdminClient,
  patient: StarterPatient,
  current: StarterActivation | null,
): Promise<AccessOnlyActivation> {
  const currentHasPlans = !!current?.nutrition_plan_id && (current.workout_plan_ids?.length ?? 0) > 0;
  if (current?.status === 'ready' && currentHasPlans) {
    return {
      activation: current,
      exposedStatus: 'ready',
      clinicalBlock: false,
      conditions: [],
    };
  }

  const restrictions = patient.dietary_restrictions ?? [];
  const blockers = getBlockingConditions(restrictions);
  const clinicalBlock = blockers.length > 0;
  const window = starterWindow();

  const { data, error } = await admin.from('starter_plan_activations').upsert({
    patient_id: patient.id,
    valid_from: window.validFrom,
    valid_until: window.validUntil,
    engine_version: STARTER_ENGINE_VERSION,
    training_level: safeStarterLevel(patient.starter_training_level, inferLevelFromActivity(patient.activity_level)),
    nutrition_level: safeStarterLevel(patient.starter_nutrition_level, inferLevelFromActivity(patient.activity_level)),
    status: clinicalBlock ? 'blocked' : 'failed',
    whatsapp_status: 'not_requested',
    error_json: clinicalBlock
      ? { condition_codes: blockers.map((blocker) => blocker.value), reason: 'professional_review_required' } as Json
      : { reason: 'access_released_before_starter_generation' } as Json,
  }, { onConflict: 'patient_id' }).select('id,status,whatsapp_status,nutrition_plan_id,workout_plan_ids,valid_until,updated_at').single();

  if (error || !data) {
    console.warn('[onboarding/finish] access-only activation failed', error);
    return {
      activation: null,
      exposedStatus: clinicalBlock ? 'blocked' : 'deferred',
      clinicalBlock,
      conditions: blockers.map((blocker) => ({ value: blocker.value, label: blocker.label })),
    };
  }

  return {
    activation: data as StarterActivation,
    exposedStatus: clinicalBlock ? 'blocked' : 'deferred',
    clinicalBlock,
    conditions: blockers.map((blocker) => ({ value: blocker.value, label: blocker.label })),
  };
}

async function createProactiveEvent(
  supabase: SupabaseClient,
  patientId: string,
  profileName: string,
) {
  try {
    const { createApexEvent } = await import('@/lib/apex-proactive/engine');
    const { getCurrentTier } = await import('@/lib/tiers');
    await createApexEvent(supabase, {
      patientId,
      profileName,
      tier: await getCurrentTier(supabase),
      triggerType: 'new_plan_generated',
      payload: { diffSummary: 'programa inicial Apexy de 30 dias gerado' },
    });
  } catch (error) {
    console.error('[starter-plan] proactive event failed', error);
  }
}

export async function POST(_request: NextRequest) {
  const supabase = await createClient();
  const admin = createAdminClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { access_only: accessOnly } = await readFinishBody(_request);

  const { data: profile } = await supabase
    .from('profiles')
    .select('id,name,phone,country,locale')
    .eq('user_id', user.id)
    .single();
  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 404 });

  let { data: patientData } = await supabase
    .from('patients')
    .select(PATIENT_SELECT)
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (!patientData) {
    const { data: created, error } = await supabase
      .from('patients')
      .insert({ profile_id: profile.id, subscription_tier: 'free' })
      .select(PATIENT_SELECT)
      .single();
    if (error || !created) return NextResponse.json({ error: 'patient_create_failed' }, { status: 500 });
    patientData = created;
  }
  const patient = patientData as unknown as StarterPatient;

  const nowIso = new Date().toISOString();
  const isFirstStart = !patient.subscription_started_at;
  await supabase.from('patients').update({
    onboarding_completed_at: nowIso,
    ...(isFirstStart ? { subscription_started_at: nowIso } : {}),
  }).eq('id', patient.id);

  if (isFirstStart) {
    await logTierChange(supabase, {
      patient_id: patient.id,
      from_tier: null,
      to_tier: (patient.subscription_tier ?? 'free') as Tier,
      reason: 'signup',
      actor_profile_id: profile.id,
    });
    await trackEvent(supabase, { name: 'onboarding_completed', props: { duration_ms: 0 } }, {
      patient_id: patient.id,
      profile_id: profile.id,
    });
  }

  try {
    await earnTokensWithClient(supabase, patient.id, 'welcome_bonus', {
      sourceKind: 'onboarding', sourceId: patient.id,
    });
  } catch (error) {
    console.warn('[onboarding/finish] welcome bonus failed', error);
  }

  const current = await existingActivation(admin, patient.id);
  if (accessOnly) {
    const access = await ensureAccessOnlyActivation(admin, patient, current);
    return NextResponse.json({
      ok: true,
      patient_id: patient.id,
      can_enter_app: true,
      plan_status: access.exposedStatus,
      clinical_block: access.clinicalBlock,
      conditions: access.conditions,
      valid_until: access.activation?.valid_until ?? null,
      activation_id: access.activation?.id ?? null,
    });
  }

  const deliveryIsPending = current?.status === 'ready' && current.whatsapp_status === 'pending';
  const currentHasPlans = !!current?.nutrition_plan_id && (current.workout_plan_ids?.length ?? 0) > 0;
  if (current?.status === 'blocked' || (current?.status === 'ready' && currentHasPlans && !deliveryIsPending)) {
    return activationResponse(patient.id, current);
  }
  if (current?.status === 'generating') {
    const ageMs = Date.now() - new Date(current.updated_at).getTime();
    if (ageMs < 15 * 1000) return activationResponse(patient.id, current, 202);
  }

  const restrictions = patient.dietary_restrictions ?? [];
  let provisional: StarterPlanBundle;
  let usedFallbackTemplate = false;
  try {
    const starter = buildTemplateStarterPlan(profile.name, patient);
    provisional = starter.bundle;
    usedFallbackTemplate = starter.usedFallback;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message !== 'starter_profile_underage') throw error;
    const blockedBase = buildStarterPlan({
      patientName: profile.name,
      sex: patient.sex ?? 'unspecified',
      birthDate: fallbackBirthDate(),
      heightCm: patient.height_cm ?? 170,
      weightKg: patient.current_weight_kg ?? 65,
      activityLevel: patient.activity_level ?? 'light',
      nutritionGoal: 'maintenance',
      restrictions,
      bodyFocusRegions: patient.body_focus_regions ?? [],
      bodyFocusPriorities: patient.body_focus_priorities ?? {},
      trainingLevel: 1,
      nutritionLevel: 1,
      trainingDaysPerWeek: 2,
      trainingEnvironment: 'bodyweight',
    });
    const { data: blocked } = await admin.from('starter_plan_activations').upsert({
      patient_id: patient.id,
      valid_from: blockedBase.validFrom,
      valid_until: blockedBase.validUntil,
      engine_version: STARTER_ENGINE_VERSION,
      training_level: blockedBase.trainingLevel,
      nutrition_level: blockedBase.nutritionLevel,
      status: 'blocked',
      whatsapp_status: 'not_requested',
      error_json: { reason: 'underage_requires_professional_review' } as Json,
    }, { onConflict: 'patient_id' }).select('id').single();
    await trackEvent(supabase, {
      name: 'clinical_block_triggered',
      props: { condition_codes: ['underage'], action: 'skip_starter_plan' },
    }, { patient_id: patient.id, profile_id: profile.id });
    return NextResponse.json({
      ok: true,
      patient_id: patient.id,
      can_enter_app: true,
      plan_status: 'blocked',
      clinical_block: true,
      conditions: [{ value: 'underage', label: 'Revisao profissional obrigatoria' }],
      activation_id: blocked?.id,
    });
  }

  if (hasBlockingClinicalConditions(restrictions)) {
    const blockers = getBlockingConditions(restrictions);
    const { data: blocked } = await admin.from('starter_plan_activations').upsert({
      patient_id: patient.id,
      valid_from: provisional.validFrom,
      valid_until: provisional.validUntil,
      engine_version: STARTER_ENGINE_VERSION,
      training_level: provisional.trainingLevel,
      nutrition_level: provisional.nutritionLevel,
      status: 'blocked',
      whatsapp_status: 'not_requested',
      error_json: { condition_codes: blockers.map((blocker) => blocker.value) } as Json,
    }, { onConflict: 'patient_id' }).select('id,status,whatsapp_status,nutrition_plan_id,workout_plan_ids,valid_until,updated_at').single();
    await trackEvent(supabase, {
      name: 'clinical_block_triggered',
      props: { condition_codes: blockers.map((blocker) => blocker.value), action: 'skip_starter_plan' },
    }, { patient_id: patient.id, profile_id: profile.id });
    return NextResponse.json({
      ok: true,
      patient_id: patient.id,
      can_enter_app: true,
      plan_status: 'blocked',
      clinical_block: true,
      conditions: blockers.map((blocker) => ({ value: blocker.value, label: blocker.label })),
      activation_id: blocked?.id,
    });
  }

  let activation = current;
  if (activation) {
    const { data } = await admin.from('starter_plan_activations').update({
      status: 'generating', error_json: null,
    }).eq('id', activation.id).select('id,status,whatsapp_status,nutrition_plan_id,workout_plan_ids,valid_until,updated_at').single();
    activation = data as StarterActivation;
  } else {
    const { data, error } = await admin.from('starter_plan_activations').insert({
      patient_id: patient.id,
      valid_from: provisional.validFrom,
      valid_until: provisional.validUntil,
      engine_version: provisional.engineVersion,
      training_level: provisional.trainingLevel,
      nutrition_level: provisional.nutritionLevel,
      status: 'generating',
      whatsapp_status: patient.starter_plan_whatsapp_opt_in ? 'pending' : 'skipped_no_consent',
    }).select('id,status,whatsapp_status,nutrition_plan_id,workout_plan_ids,valid_until,updated_at').single();
    if (error || !data) {
      const raced = await existingActivation(admin, patient.id);
      if (raced) return activationResponse(patient.id, raced, 202);
      return NextResponse.json({
        ok: true,
        patient_id: patient.id,
        can_enter_app: true,
        plan_status: 'failed',
        error: 'starter_activation_failed',
      });
    }
    activation = data as StarterActivation;
  }

  let nutritionPlanId: string | null = null;
  let workoutPlanIds: string[] = [];
  try {
    const [{ data: existingNutrition }, { data: existingWorkouts }] = await Promise.all([
      supabase.from('nutrition_plans').select('id').eq('patient_id', patient.id).in('source', ['ai', 'template_cached']).limit(1).maybeSingle(),
      supabase.from('workout_plans').select('id').eq('patient_id', patient.id).in('source', ['ai', 'template_cached']),
    ]);
    nutritionPlanId = existingNutrition?.id ?? await persistNutritionPlan(admin, patient.id, provisional, patient);
    workoutPlanIds = existingWorkouts && existingWorkouts.length > 0
      ? existingWorkouts.map((plan) => plan.id)
      : await persistWorkoutPlans(admin, patient.id, profile.id, provisional);

    const { data: ready } = await admin.from('starter_plan_activations').update({
      nutrition_plan_id: nutritionPlanId,
      workout_plan_ids: workoutPlanIds,
      status: 'ready',
      error_json: null,
    }).eq('id', activation.id).select('id,status,whatsapp_status,nutrition_plan_id,workout_plan_ids,valid_until,updated_at').single();
    activation = ready as StarterActivation;

    await trackEvent(supabase, {
      name: 'starter_plans_generated',
      props: {
        engine_version: provisional.engineVersion,
        training_level: provisional.trainingLevel,
        nutrition_level: provisional.nutritionLevel,
        external_model_call: false,
        template_cached: true,
        fallback_template_used: usedFallbackTemplate,
        template_family: templateFamilyForGoal(provisional),
      },
    }, { patient_id: patient.id, profile_id: profile.id });
    await createProactiveEvent(supabase, patient.id, profile.name);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[starter-plan] generation failed', error);
    await admin.from('starter_plan_activations').update({
      status: 'failed', error_json: { message: message.slice(0, 500) } as Json,
    }).eq('id', activation.id);
    return NextResponse.json({
      ok: true,
      patient_id: patient.id,
      can_enter_app: true,
      plan_status: 'failed',
      error: 'starter_generation_failed',
    });
  }

  if (!patient.starter_plan_whatsapp_opt_in) {
    await admin.from('starter_plan_activations').update({ whatsapp_status: 'skipped_no_consent' }).eq('id', activation.id);
    return activationResponse(patient.id, { ...activation, whatsapp_status: 'skipped_no_consent' });
  }

  const { normalizeWhatsAppPhone, deliverStarterPlanOnWhatsApp, deliveryStatus } = await import('@/lib/starter-plan/delivery');
  const phone = normalizeWhatsAppPhone(profile.phone, profile.country ?? 'BR');
  if (!phone) {
    await admin.from('starter_plan_activations').update({ whatsapp_status: 'skipped_no_phone' }).eq('id', activation.id);
    return activationResponse(patient.id, { ...activation, whatsapp_status: 'skipped_no_phone' });
  }

  try {
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://apexy.app').replace(/\/+$/, '');
    const { renderStarterNutritionPdf, renderStarterWorkoutPdf } = await import('@/lib/starter-plan/pdf');
    const [nutritionPdf, workoutPdf] = await Promise.all([
      renderStarterNutritionPdf({ patientName: profile.name, bundle: provisional, logoUrl: `${siteUrl}/brand/apexy-wordmark-t.png` }),
      renderStarterWorkoutPdf({ patientName: profile.name, bundle: provisional, logoUrl: `${siteUrl}/brand/apexy-wordmark-t.png` }),
    ]);
    const receipts = await deliverStarterPlanOnWhatsApp({
      phone,
      patientName: profile.name,
      bundle: provisional,
      nutritionPdf,
      workoutPdf,
    });
    const whatsappStatus = deliveryStatus(receipts);
    await admin.from('starter_plan_activations').update({
      whatsapp_status: whatsappStatus,
      whatsapp_receipts: receipts as unknown as Json,
    }).eq('id', activation.id);
    await trackEvent(supabase, {
      name: 'starter_plans_whatsapp_delivery',
      props: { status: whatsappStatus, error_count: receipts.errors.length },
    }, { patient_id: patient.id, profile_id: profile.id });
    return activationResponse(patient.id, { ...activation, whatsapp_status: whatsappStatus });
  } catch (error) {
    console.error('[starter-plan] PDF or WhatsApp delivery failed', error);
    await admin.from('starter_plan_activations').update({
      whatsapp_status: 'failed',
      whatsapp_receipts: { error: error instanceof Error ? error.message.slice(0, 500) : String(error).slice(0, 500) } as Json,
    }).eq('id', activation.id);
    return activationResponse(patient.id, { ...activation, whatsapp_status: 'failed' });
  }
}
