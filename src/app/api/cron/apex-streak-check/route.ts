// src/app/api/cron/apex-streak-check/route.ts
//
// Cron de "streak em risco" do Apex Coach Proativo. Roda de hora em hora
// (vercel.json) e, para cada paciente com preferencias salvas cuja hora local
// caia em 20h, calcula o streak atual a partir de daily_checkins. Se o streak
// for >= 3 dias e ainda nao houve check-in hoje, dispara createApexEvent com
// trigger_type='streak_breaking'. O engine cuida de dedup (window de 20h),
// quiet hours, caps por tier e selecao de canais.
//
// Autenticacao: header `Authorization: Bearer <CRON_SECRET>`. Vercel Cron envia
// esse header automaticamente quando CRON_SECRET esta configurado nas env vars.
//
// Nota: patients.current_streak nao existe no schema — calculamos contando dias
// consecutivos com check-in para tras a partir de ontem (hoje ainda nao bateu).
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createApexEvent } from '@/lib/apex-proactive/engine';

function isCronRequest(req: Request): boolean {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '');
  return !!process.env.CRON_SECRET && secret === process.env.CRON_SECRET;
}

function localDateAtMidnight(now: Date, timeZone: string): Date {
  // Hora local em uma timezone IANA → Date cujo "wall-clock" eh local meia-noite.
  const local = new Date(now.toLocaleString('en-US', { timeZone }));
  local.setHours(0, 0, 0, 0);
  return local;
}

function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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

  const { data: prefs } = await supabase
    .from('apex_delivery_preferences')
    .select('patient_id, timezone')
    .limit(2000);

  const candidates = (prefs ?? []).filter((p) => {
    try {
      return (
        new Date(now.toLocaleString('en-US', { timeZone: p.timezone })).getHours() === 20
      );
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

    // Janela de 30 dias suficiente pro streak na pratica.
    const cutoff = ymd(new Date(now.getTime() - 30 * 24 * 3600_000));
    const { data: ck } = await supabase
      .from('daily_checkins')
      .select('date')
      .eq('patient_id', patient.id)
      .gte('date', cutoff)
      .order('date', { ascending: false });

    const dates = new Set((ck ?? []).map((r) => r.date as string));

    // "Hoje" e "ontem" sempre na timezone local do paciente.
    const todayLocal = localDateAtMidnight(now, p.timezone);
    const todayStr = ymd(todayLocal);

    // Se ja bateu check-in hoje, nao ha risco.
    if (dates.has(todayStr)) {
      skipped++;
      continue;
    }

    // Conta dias consecutivos para tras a partir de ontem.
    let streak = 0;
    const cursor = new Date(todayLocal.getTime() - 24 * 3600_000);
    for (let i = 0; i < 30; i++) {
      const dayStr = ymd(cursor);
      if (dates.has(dayStr)) {
        streak++;
        cursor.setTime(cursor.getTime() - 24 * 3600_000);
      } else {
        break;
      }
    }

    if (streak < 3) {
      skipped++;
      continue;
    }

    const profileName = (patient.profiles as { name?: string } | null)?.name ?? 'voce';
    const tier = (patient.subscription_tier as 'free' | 'pro' | 'master') ?? 'free';
    const res = await createApexEvent(supabase, {
      patientId: patient.id,
      profileName,
      tier,
      triggerType: 'streak_breaking',
      payload: { streakCount: streak, hoursLeft: 4 },
    });
    if (res.status === 'delivered') created++;
    else skipped++;
  }

  console.log(
    `[apex-streak-check] candidates=${candidates.length} created=${created} skipped=${skipped}`,
  );
  return NextResponse.json({
    ok: true,
    candidates: candidates.length,
    created,
    skipped,
  });
}

export const POST = GET;
