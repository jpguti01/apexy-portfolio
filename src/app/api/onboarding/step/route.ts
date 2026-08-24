import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { MAX_MOTIVATIONS, VALID_MOTIVATION_SLUGS } from '@/lib/onboarding/motivations';
import type { Database } from '@/types/database';

const MOTIVATION_SLUGS = Array.from(VALID_MOTIVATION_SLUGS) as [string, ...string[]];
type PatientRow = Database['public']['Tables']['patients']['Row'];
type PatientDraftRow = Pick<
  PatientRow,
  | 'nickname'
  | 'birth_date'
  | 'sex'
  | 'height_cm'
  | 'current_weight_kg'
  | 'body_focus_regions'
  | 'body_focus_priorities'
  | 'activity_level'
  | 'starter_training_level'
  | 'starter_nutrition_level'
  | 'training_days_per_week'
  | 'training_environment'
  | 'starter_plan_whatsapp_opt_in'
  | 'nutrition_goal'
  | 'goal'
  | 'target_weight_kg'
  | 'target_date'
  | 'dietary_restrictions'
  | 'motivations'
  | 'subscription_tier'
  | 'onboarding_completed_at'
>;

const BODY_FOCUS_REGIONS = [
  'peito',
  'costas',
  'abdomen',
  'bracos',
  'biceps',
  'triceps',
  'antebraco',
  'pernas',
  'posteriores',
  'gluteos',
  'ombros',
  'panturrilha',
  'trapezio',
  'core',
  'corpo_todo',
] as const;

const BODY_FOCUS_PRIORITIES = z.record(
  z.enum(BODY_FOCUS_REGIONS),
  z.enum(['primary', 'secondary']),
);

const DataSchema = z
  .object({
    nickname: z.string().max(30).optional(),
    birth_date: z.string().optional(),
    sex: z.enum(['male', 'female', 'unspecified']).optional(),
    height_cm: z.number().int().min(120).max(230).optional(),
    current_weight_kg: z.number().min(30).max(250).optional(),
    body_focus_regions: z.array(z.enum(BODY_FOCUS_REGIONS)).optional(),
    body_focus_priorities: BODY_FOCUS_PRIORITIES.optional(),
    somatotype: z.enum(['ectomorph', 'mesomorph', 'endomorph']).optional(),
    activity_level: z
      .enum(['sedentary', 'light', 'moderate', 'intense', 'athlete'])
      .optional(),
    starter_training_level: z.number().int().min(1).max(5).optional(),
    starter_nutrition_level: z.number().int().min(1).max(5).optional(),
    training_days_per_week: z.number().int().min(2).max(5).optional(),
    training_environment: z.enum(['bodyweight', 'home_basic', 'gym']).optional(),
    starter_plan_whatsapp_opt_in: z.boolean().optional(),
    nutrition_goal: z
      .enum(['cutting', 'bulking', 'maintenance', 'recomposition', 'food_reeducation'])
      .optional(),
    goal: z.string().max(500).optional(),
    target_weight_kg: z.number().min(30).max(250).optional(),
    target_date: z.string().optional(),
    dietary_restrictions: z.array(z.string()).optional(),
    phone: z.string().max(20).optional(),
    motivations: z.array(z.enum(MOTIVATION_SLUGS)).max(MAX_MOTIVATIONS).optional(),
  })
  .strict();

const BodySchema = z.object({
  step: z.string(),
  data: DataSchema,
});

const PATIENT_DRAFT_SELECT = [
  'nickname',
  'birth_date',
  'sex',
  'height_cm',
  'current_weight_kg',
  'body_focus_regions',
  'body_focus_priorities',
  'activity_level',
  'starter_training_level',
  'starter_nutrition_level',
  'training_days_per_week',
  'training_environment',
  'starter_plan_whatsapp_opt_in',
  'nutrition_goal',
  'goal',
  'target_weight_kg',
  'target_date',
  'dietary_restrictions',
  'motivations',
  'subscription_tier',
  'onboarding_completed_at',
].join(',');

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, phone')
    .eq('user_id', user.id)
    .single();
  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 404 });

  const { data: patientRaw } = await supabase
    .from('patients')
    .select(PATIENT_DRAFT_SELECT)
    .eq('profile_id', profile.id)
    .maybeSingle();
  const patient = patientRaw as unknown as PatientDraftRow | null;

  return NextResponse.json({
    ok: true,
    tier: patient?.subscription_tier ?? 'free',
    completed: Boolean(patient?.onboarding_completed_at),
    data: patient
      ? {
          ...patient,
          phone: profile.phone ?? '',
        }
      : {
          phone: profile.phone ?? '',
        },
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'invalid_body', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, phone')
    .eq('user_id', user.id)
    .single();
  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 404 });

  const { phone, ...patientPatch } = parsed.data.data;

  if (typeof phone === 'string' && phone.length > 0) {
    await supabase.from('profiles').update({ phone }).eq('id', profile.id);
  }

  if (Object.keys(patientPatch).length === 0) {
    return NextResponse.json({ ok: true });
  }

  const { data: existingPatient } = await supabase
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (existingPatient) {
    const { error } = await supabase
      .from('patients')
      .update(patientPatch)
      .eq('id', existingPatient.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  } else {
    const { error } = await supabase
      .from('patients')
      .insert({ profile_id: profile.id, ...patientPatch });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
