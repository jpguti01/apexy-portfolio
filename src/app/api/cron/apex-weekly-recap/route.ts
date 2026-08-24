// src/app/api/cron/apex-weekly-recap/route.ts
//
// Cron semanal do Apex Coach Proativo. Roda 1x/semana (domingo 09h UTC) e gera
// um recap personalizado via Claude para cada paciente que teve atividade nos
// ultimos 7 dias. O engine cuida de dedup (window 144h ~= 6 dias para weekly_recap)
// — re-executar o cron na mesma semana nao duplica eventos.
//
// Autenticacao: header `Authorization: Bearer <CRON_SECRET>`. Vercel Cron envia
// esse header automaticamente quando CRON_SECRET esta configurado.
//
// Observacoes:
// - Pacientes sem nenhum check-in na janela sao pulados (sem dado pra recap).
// - Claude tem fallback no helper, entao falha de LLM nao quebra o cron.
// - Achievements/streak vao zerados na v1 — Tasks futuras agregam esses dados
//   no payload do recap.
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createApexEvent } from '@/lib/apex-proactive/engine';
import { renderWeeklyRecap } from '@/lib/apex-proactive/claude-messages';

function isCronRequest(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return req.headers.get('authorization')?.replace('Bearer ', '') === secret;
}

export async function GET(req: Request) {
  if (!isCronRequest(req)) return NextResponse.json({ ok: false }, { status: 401 });

  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const now = new Date();
  const startWeek = new Date(now.getTime() - 7 * 24 * 3600_000);

  const { data: patients } = await supabase
    .from('patients')
    .select('id, subscription_tier, profiles!inner(name)')
    .limit(2000);

  let created = 0;
  let skipped = 0;
  let scanned = 0;

  for (const pt of patients ?? []) {
    scanned++;
    const { data: checkins } = await supabase
      .from('daily_checkins')
      .select('weight_kg, trained, date')
      .eq('patient_id', pt.id)
      .gte('date', startWeek.toISOString().slice(0, 10))
      .order('date', { ascending: true });

    if (!checkins || checkins.length === 0) {
      skipped++;
      continue;
    }

    const weightStart = (checkins[0]?.weight_kg as number | null) ?? null;
    const weightEnd = (checkins[checkins.length - 1]?.weight_kg as number | null) ?? null;
    const trainingsDone = checkins.filter((c) => c.trained === true).length;

    const profileName = (pt.profiles as { name?: string } | null)?.name ?? 'voce';
    const tier = (pt.subscription_tier as 'free' | 'pro' | 'master') ?? 'free';

    const claudeMsg = await renderWeeklyRecap({
      profileName,
      weightStart,
      weightEnd,
      checkinsCount: checkins.length,
      trainingsDone,
      achievementsUnlocked: [],
      streakEnd: 0,
    });

    const res = await createApexEvent(supabase, {
      patientId: pt.id,
      profileName,
      tier,
      triggerType: 'weekly_recap',
      payload: { checkinsCount: checkins.length, trainingsDone } as Record<string, unknown>,
      claudeRendered: claudeMsg,
    });
    if (res.status === 'delivered') created++;
    else skipped++;
  }

  console.log(
    `[apex-weekly-recap] scanned=${scanned} created=${created} skipped=${skipped}`,
  );
  return NextResponse.json({ ok: true, scanned, created, skipped });
}

export const POST = GET;
