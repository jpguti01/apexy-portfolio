// src/app/api/cron/apex-briefing/route.ts
//
// Cron de "morning briefing" do Apex Coach Proativo. Roda de hora em hora
// (vercel.json) e, para cada paciente com preferencias salvas, verifica se o
// horario local cai na janela 07h–09h. Se cai, dispara createApexEvent com
// trigger_type='morning_briefing'. O engine cuida de dedup (window de 20h),
// quiet hours, caps por tier e selecao de canais.
//
// Autenticacao: header `Authorization: Bearer <CRON_SECRET>`. Vercel Cron envia
// esse header automaticamente quando CRON_SECRET esta configurado nas env vars.
//
// CRON_SECRET deve ser definido em .env.local (dev) e nas environment variables
// do Vercel (preview + production). Veja .env.example.
import { NextResponse } from 'next/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createApexEvent } from '@/lib/apex-proactive/engine';
import { runReviewRequestFlow, refreshDoctorPercentile } from '@/lib/reviews/request-flow';
import { deleteSoftDeletedAccounts } from '@/lib/lgpd/delete-accounts';
import { sendWeeklyRecaps, isWeeklyRecapWindow } from '@/lib/rewards/weekly-recap';

function isCronRequest(req: Request): boolean {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '');
  return !!process.env.CRON_SECRET && secret === process.env.CRON_SECRET;
}

interface DayContext {
  highlightMeal: string;
  trainingName: string;
}

async function resolveTodaysMealAndTraining(
  supabase: SupabaseClient<Database>,
  patientId: string,
): Promise<DayContext> {
  // training_plans nao existe no schema atual — defaultamos para 'descanso'.
  // Quando o catalogo de treinos chegar, este lookup pode evoluir.
  const { data: meals } = await supabase
    .from('nutrition_plan_meals')
    .select('meal_type, nutrition_plans!inner(patient_id)')
    .eq('nutrition_plans.patient_id', patientId)
    .limit(1);

  return {
    highlightMeal: (meals?.[0]?.meal_type as string | undefined) ?? 'almoco',
    trainingName: 'descanso',
  };
}

export async function GET(req: Request) {
  if (!isCronRequest(req)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const now = new Date();

  // Busca todas as preferencias de entrega (1 row por paciente max). Pacientes
  // sem row ficam de fora — ainda nao opt-in. (Futuro: incluir defaults por tz.)
  const { data: prefs } = await supabase
    .from('apex_delivery_preferences')
    .select('patient_id, timezone')
    .limit(2000);

  const candidates = (prefs ?? []).filter((p) => {
    try {
      const localHour = new Date(
        now.toLocaleString('en-US', { timeZone: p.timezone }),
      ).getHours();
      return localHour >= 7 && localHour <= 9;
    } catch {
      return false;
    }
  });

  let created = 0;
  let skipped = 0;
  for (const p of candidates) {
    const { data: patient } = await supabase
      .from('patients')
      .select('id, profile_id, subscription_tier, profiles!inner(name)')
      .eq('id', p.patient_id)
      .maybeSingle();
    if (!patient) {
      skipped++;
      continue;
    }
    const profileName = (patient.profiles as { name?: string } | null)?.name ?? 'voce';
    const tier = (patient.subscription_tier as 'free' | 'pro' | 'master') ?? 'free';

    const ctx = await resolveTodaysMealAndTraining(supabase, patient.id);
    const res = await createApexEvent(supabase, {
      patientId: patient.id,
      profileName,
      tier,
      triggerType: 'morning_briefing',
      payload: ctx as unknown as Record<string, unknown>,
    });
    if (res.status === 'delivered') created++;
    else skipped++;
  }

  // Fase 3B: review request flow (mark completed + send email) + refresh percentile MV.
  // Idempotente: marca s� appointments com slot.date < today que ainda est�o 'confirmed';
  // envia email s� pra completed sem token. Cap de 50 emails/run.
  const reviewFlow = await runReviewRequestFlow(supabase);
  const percentileRefresh = await refreshDoctorPercentile(supabase);

  // LGPD art. 18, VI: hard delete de contas em soft delete >30 dias.
  // Consolidado aqui pra ficar dentro do limite Hobby (2 crons no vercel.json).
  const lgpdDelete = await deleteSoftDeletedAccounts(supabase, 30);

  // B5.1 — notificação de renovação de assinatura (3 dias antes da expiração).
  // Busca pacientes Pro/Master com expires_at em [now, now+3d]. createApexEvent
  // dedupa por janela de 24h (DEFAULT_DEDUP_HOURS), então roda 1x/dia sem spam.
  const renewalCutoff = new Date(now.getTime() + 3 * 24 * 3600_000).toISOString();
  const { data: expiringPatients } = await supabase
    .from('patients')
    .select('id, subscription_tier, subscription_expires_at, profiles!inner(name)')
    .in('subscription_tier', ['pro', 'master'])
    .gte('subscription_expires_at', now.toISOString())
    .lte('subscription_expires_at', renewalCutoff);

  let renewalCreated = 0;
  for (const ep of (expiringPatients ?? [])) {
    const expiresAt = (ep as { subscription_expires_at: string }).subscription_expires_at;
    const daysLeft = Math.max(0, Math.ceil(
      (new Date(expiresAt).getTime() - now.getTime()) / (24 * 3600_000),
    ));
    const tier = (ep.subscription_tier as 'pro' | 'master') ?? 'pro';
    const tierLabel = tier === 'master' ? 'Master' : 'Pro';
    const profileName = (ep.profiles as { name?: string } | null)?.name ?? 'voce';
    const res = await createApexEvent(supabase, {
      patientId: ep.id,
      profileName,
      tier,
      triggerType: 'subscription_renewal_due',
      payload: { daysLeft, tierLabel } as Record<string, unknown>,
    });
    if (res.status === 'delivered' || res.status === 'pending') renewalCreated++;
  }

  // Apex Rewards weekly recap — só dispara segunda 8h America/Sao_Paulo.
  // Best-effort: falhar não afeta resto do briefing.
  let rewardsRecap: Awaited<ReturnType<typeof sendWeeklyRecaps>> | null = null;
  if (isWeeklyRecapWindow(now)) {
    try {
      rewardsRecap = await sendWeeklyRecaps({ limit: 100, includeZeroEarners: true });
    } catch (err) {
      console.warn('[apex-briefing] rewards weekly recap failed', err);
    }
  }

  console.log(
    `[apex-briefing] candidates=${candidates.length} created=${created} skipped=${skipped} ` +
    `marked=${reviewFlow.marked_completed} emails=${reviewFlow.emails_sent} ` +
    `pctRefresh=${percentileRefresh.ok ? 'ok' : percentileRefresh.error} ` +
    `lgpdDeleted=${lgpdDelete.deleted}/${lgpdDelete.candidates} ` +
    `renewals=${renewalCreated}/${(expiringPatients ?? []).length}` +
    (rewardsRecap ? ` rewardsRecap=${rewardsRecap.emailsSent}/${rewardsRecap.enrolledTotal}` : ''),
  );
  return NextResponse.json({
    ok: true,
    candidates: candidates.length,
    created,
    skipped,
    review_flow: reviewFlow,
    percentile_refresh: percentileRefresh,
    lgpd_delete: lgpdDelete,
    renewals: { created: renewalCreated, candidates: (expiringPatients ?? []).length },
    rewards_recap: rewardsRecap,
  });
}

export const POST = GET;
