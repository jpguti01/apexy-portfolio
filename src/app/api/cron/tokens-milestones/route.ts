// src/app/api/cron/tokens-milestones/route.ts
//
// Cron diário (06:30 UTC) — avalia milestones para pacientes ativos.
// Pacientes ativos = aqueles com qualquer token transaction nas últimas
// 24h. Cobre o caso onde streaks/referrals/saves cruzaram o threshold
// sem que houvesse trigger síncrono.

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { evaluateMilestonesForPatient } from '@/lib/tokens';
import { isAuthorizedCronRequest } from '@/lib/security/cron-auth';

function isAuthorized(req: Request): boolean {
  return isAuthorizedCronRequest(req);
}

export async function GET(req: Request): Promise<NextResponse> {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const sb = await createClient();
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await sb
    .from('token_transactions')
    .select('patient_id')
    .gte('created_at', cutoff);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const unique = Array.from(new Set((data ?? []).map((r) => r.patient_id)));
  let unlocked = 0;
  for (const pid of unique) {
    const u = await evaluateMilestonesForPatient(sb, pid);
    unlocked += u.length;
  }

  return NextResponse.json(
    { ok: true, processed: unique.length, unlocked },
    { status: 200 }
  );
}
