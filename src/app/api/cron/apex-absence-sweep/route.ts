// src/app/api/cron/apex-absence-sweep/route.ts
//
// Cron diario do Apex Coach Proativo que detecta pacientes ausentes (48h+ sem
// check-in) e dispara o trigger `missed_checkin_2d`. Roda 1x/dia (12h UTC) e
// varre todos os pacientes (limite 2000). O engine cuida de dedup (window de
// 72h para esse trigger), quiet hours, caps por tier e selecao de canais.
//
// Autenticacao: header `Authorization: Bearer <CRON_SECRET>`. Vercel Cron envia
// esse header automaticamente quando CRON_SECRET esta configurado nas env vars.
//
// Observacoes:
// - Usamos um `cutoff` universal (UTC date - 48h) para definir ausencia. Sem
//   timezone por paciente — bom o suficiente pra v1, ja que dedup do engine
//   evita repeticao indevida.
// - Pacientes sem nenhum check-in (lastDate=null) tambem disparam — fresh
//   signups recebem o nudge depois de 48h. Comportamento desejado.
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createApexEvent } from '@/lib/apex-proactive/engine';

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

  // Cutoff: qualquer paciente com ultimo check-in mais antigo que 48h dispara.
  const cutoff = new Date(Date.now() - 48 * 3600_000).toISOString().slice(0, 10);

  const { data: patients } = await supabase
    .from('patients')
    .select('id, subscription_tier, profiles!inner(name)')
    .limit(2000);

  let created = 0;
  let skipped = 0;
  let scanned = 0;

  for (const pt of patients ?? []) {
    scanned++;
    const { data: last } = await supabase
      .from('daily_checkins')
      .select('date')
      .eq('patient_id', pt.id)
      .order('date', { ascending: false })
      .limit(1);
    const lastDate = (last?.[0]?.date as string | undefined) ?? null;

    // Se o ultimo check-in eh igual/depois do cutoff, paciente esta ativo — pula.
    if (lastDate && lastDate >= cutoff) {
      skipped++;
      continue;
    }

    const profileName = (pt.profiles as { name?: string } | null)?.name ?? 'voce';
    const tier = (pt.subscription_tier as 'free' | 'pro' | 'master') ?? 'free';
    const res = await createApexEvent(supabase, {
      patientId: pt.id,
      profileName,
      tier,
      triggerType: 'missed_checkin_2d',
      payload: {},
    });
    if (res.status === 'delivered') created++;
    else skipped++;
  }

  console.log(
    `[apex-absence-sweep] scanned=${scanned} created=${created} skipped=${skipped}`,
  );
  return NextResponse.json({ ok: true, scanned, created, skipped });
}

export const POST = GET;
