import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { resolveCurrentDoctorId } from '@/lib/academy/ownership';
import { canDoctorUseAgent } from '@/lib/agents/registry';
import { generatePlanDraft, type PatientContext } from '@/lib/agents/runners/plano-generator';
import { createApproval } from '@/lib/agents/approvals';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/agents/rascunho-plano
 *
 * Body: { patient_id: string }
 *
 * Gera rascunho de plano alimentar via Claude pro paciente e cria approval
 * com kind='plan_draft'. Doctor revisa em /aprovacoes antes de enviar.
 *
 * Requer plano Master ou add-on legado Assistente ativo.
 */
export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  const role = (profile as { role?: string } | null)?.role;
  if (role !== 'doctor' && role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const doctorId = await resolveCurrentDoctorId(sb, user.id);
  if (!doctorId) return NextResponse.json({ error: 'no_doctor_record' }, { status: 403 });

  // Gate por plano: Rascunho de Plano é Master. Add-on legado Assistente ainda libera.
  const canUsePlanDraft = role === 'admin' || await canDoctorUseAgent(sb as never, doctorId, {
    kind: 'rascunho_plano',
    isPremium: true,
  });
  if (!canUsePlanDraft) {
    return NextResponse.json({ error: 'premium_subscription_required' }, { status: 402 });
  }

  let body: { patient_id?: string };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }
  if (!body.patient_id) {
    return NextResponse.json({ error: 'patient_id required' }, { status: 400 });
  }

  const sbAny = untyped(sb);

  // Carrega contexto do paciente
  const { data: patientData } = await sbAny
    .from('patients')
    .select('id, profile_id, birth_date, sex, height_cm, current_weight_kg, target_weight_kg, nutrition_goal, dietary_restrictions, activity_level, observations, goal, assigned_doctor_id')
    .eq('id', body.patient_id)
    .maybeSingle();
  const patient = patientData as {
    id: string;
    profile_id: string;
    birth_date: string | null;
    sex: string | null;
    height_cm: number | null;
    current_weight_kg: number | null;
    target_weight_kg: number | null;
    nutrition_goal: string | null;
    dietary_restrictions: string[] | null;
    activity_level: string | null;
    observations: string | null;
    goal: string | null;
    assigned_doctor_id: string | null;
  } | null;
  if (!patient) return NextResponse.json({ error: 'patient_not_found' }, { status: 404 });

  // Ownership guard (doctor só pode gerar pra próprios pacientes)
  if (role === 'doctor' && patient.assigned_doctor_id !== doctorId) {
    return NextResponse.json({ error: 'not_assigned_to_you' }, { status: 403 });
  }

  // Nome do paciente
  const { data: patientProfile } = await sbAny
    .from('profiles').select('name').eq('id', patient.profile_id).maybeSingle();
  const patientName = (patientProfile as { name?: string | null } | null)?.name ?? null;

  // Calcula idade
  const ageYears = patient.birth_date
    ? Math.floor((Date.now() - new Date(patient.birth_date).getTime()) / (365.25 * 86400000))
    : null;

  const [recentCheckinsRes, recentPlansRes, bodyCompositionsRes] = await Promise.all([
    sbAny
      .from('daily_checkins')
      .select('date, weight_kg, mood, trained, sleep_hours')
      .eq('patient_id', patient.id)
      .order('date', { ascending: false })
      .limit(7),
    sbAny
      .from('nutrition_plans')
      .select('title, valid_from, valid_until, created_at')
      .eq('patient_id', patient.id)
      .order('created_at', { ascending: false })
      .limit(3),
    sbAny
      .from('body_compositions')
      .select('recorded_at, weight_kg, body_fat_pct, muscle_mass_kg')
      .eq('patient_id', patient.id)
      .order('recorded_at', { ascending: false })
      .limit(3),
  ]);

  const historySummary = buildHistorySummary({
    observations: patient.observations,
    goal: patient.goal,
    targetWeightKg: patient.target_weight_kg,
    checkins: (recentCheckinsRes.data ?? []) as HistoryCheckin[],
    plans: (recentPlansRes.data ?? []) as HistoryPlan[],
    bodyCompositions: (bodyCompositionsRes.data ?? []) as HistoryBodyComposition[],
  });

  const ctx: PatientContext = {
    name: patientName,
    ageYears,
    sex: normalizeSex(patient.sex),
    heightCm: patient.height_cm,
    weightKg: patient.current_weight_kg,
    goal: patient.nutrition_goal,
    restrictions: patient.dietary_restrictions,
    preferences: patient.observations,
    historySummary,
    activityLevel: patient.activity_level,
    targetKcal: null,
  };

  // Gera draft
  const genResult = await generatePlanDraft(ctx);
  if (!genResult.ok) {
    return NextResponse.json({ error: genResult.error }, { status: 502 });
  }

  const { data: doctorAgentRow, error: doctorAgentError } = await sbAny
    .from('doctor_agents')
    .upsert(
      {
        doctor_id: doctorId,
        template_kind: 'rascunho_plano',
        enabled: true,
      },
      { onConflict: 'doctor_id,template_kind' },
    )
    .select('id')
    .single();
  const doctorAgentId = (doctorAgentRow as { id?: string } | null)?.id;
  if (doctorAgentError || !doctorAgentId) {
    return NextResponse.json({ error: 'doctor_agent_create_failed' }, { status: 500 });
  }

  // Cria agent_run wrapper + approval
  const { data: runRow, error: runError } = await sbAny
    .from('agent_runs')
    .insert({
      doctor_agent_id: doctorAgentId,
      status: 'success',
      started_at: new Date().toISOString(),
      finished_at: new Date().toISOString(),
      approvals_created: 1,
    })
    .select('id')
    .single();
  const runId = (runRow as { id?: string } | null)?.id;
  if (runError || !runId) {
    return NextResponse.json({ error: 'agent_run_create_failed' }, { status: 500 });
  }

  const approvalRes = await createApproval(sb as never, {
    agent_run_id: runId,
    doctor_id: doctorId,
    patient_id: patient.id,
    template_kind: 'rascunho_plano',
    kind: 'plan_draft',
    draft_text: genResult.draft.markdown,
    draft_json: genResult.draft.json as unknown as Record<string, unknown>,
    context_summary: `Rascunho gerado pra ${patientName ?? 'paciente'}: ${genResult.draft.json.target_kcal} kcal/dia.`,
  });
  if ('error' in approvalRes) {
    return NextResponse.json({ error: approvalRes.error }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    approval_id: approvalRes.id,
    target_kcal: genResult.draft.json.target_kcal,
    meals_count: genResult.draft.json.meals.length,
  });
}

type HistoryCheckin = {
  date: string;
  weight_kg: number | null;
  mood: number | string | null;
  trained: boolean | null;
  sleep_hours: number | null;
};

type HistoryPlan = {
  title: string | null;
  valid_from: string | null;
  valid_until: string | null;
  created_at: string | null;
};

type HistoryBodyComposition = {
  recorded_at: string;
  weight_kg: number | null;
  body_fat_pct: number | null;
  muscle_mass_kg: number | null;
};

function normalizeSex(value: string | null): PatientContext['sex'] {
  const normalized = value?.toLowerCase();
  if (!normalized) return null;
  if (['m', 'male', 'masculino', 'homem'].includes(normalized)) return 'M';
  if (['f', 'female', 'feminino', 'mulher'].includes(normalized)) return 'F';
  return 'O';
}

function buildHistorySummary(args: {
  observations: string | null;
  goal: string | null;
  targetWeightKg: number | null;
  checkins: HistoryCheckin[];
  plans: HistoryPlan[];
  bodyCompositions: HistoryBodyComposition[];
}): string {
  const parts: string[] = [];

  if (args.goal) parts.push(`Objetivo geral registrado: ${args.goal}.`);
  if (args.targetWeightKg) parts.push(`Meta de peso: ${args.targetWeightKg} kg.`);
  if (args.observations) parts.push(`Observações do especialista: ${args.observations}`);

  if (args.checkins.length > 0) {
    const checkins = args.checkins.map((checkin) => {
      const fields = [
        checkin.weight_kg != null ? `${checkin.weight_kg} kg` : null,
        checkin.trained != null ? (checkin.trained ? 'treinou' : 'não treinou') : null,
        checkin.sleep_hours != null ? `${checkin.sleep_hours}h sono` : null,
        checkin.mood != null ? `humor ${checkin.mood}` : null,
      ].filter(Boolean);
      return `${checkin.date}: ${fields.join(', ') || 'check-in sem métricas'}`;
    });
    parts.push(`Check-ins recentes: ${checkins.join(' | ')}.`);
  }

  if (args.bodyCompositions.length > 0) {
    const comps = args.bodyCompositions.map((composition) => {
      const fields = [
        composition.weight_kg != null ? `${composition.weight_kg} kg` : null,
        composition.body_fat_pct != null ? `${composition.body_fat_pct}% gordura` : null,
        composition.muscle_mass_kg != null ? `${composition.muscle_mass_kg} kg massa muscular` : null,
      ].filter(Boolean);
      return `${composition.recorded_at.slice(0, 10)}: ${fields.join(', ') || 'sem métricas principais'}`;
    });
    parts.push(`Composição corporal recente: ${comps.join(' | ')}.`);
  }

  if (args.plans.length > 0) {
    const plans = args.plans.map((plan) => (
      `${plan.title ?? 'Plano'} (${plan.valid_from ?? '?'} até ${plan.valid_until ?? '?'})`
    ));
    parts.push(`Planos recentes: ${plans.join(' | ')}.`);
  }

  return parts.join('\n') || 'Sem histórico clínico estruturado recente.';
}
