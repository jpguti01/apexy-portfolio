// src/app/api/cron/tokens-recalc-cap/route.ts
//
// Cron diário (06:00 UTC) — consolida múltiplos jobs (limite Hobby = 2 crons total):
//   1. Recalcula `tokens_earned_30d` para pacientes ativos
//   2. Recalcula trust_tier para todos os doctors
//   3. Enriquece 50 itens da food_library com tabela nutricional rica via OFF
//      (em ~32 noites, todos os 1.6k itens com barcode ficam enriquecidos)

import { NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createClient as createServiceClient } from '@supabase/supabase-js';
import { recompute30dCapWithClient } from '@/lib/tokens';
import { recalcAllDoctors } from '@/lib/trust/recalc';
import { enrichNutrimentsBatch } from '@/lib/food-library/enrich';
import { isAuthorizedCronRequest } from '@/lib/security/cron-auth';

export const maxDuration = 300;

function isAuthorized(req: Request): boolean {
  return isAuthorizedCronRequest(req);
}

export async function GET(req: Request): Promise<NextResponse> {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const sb = await createServerClient();

  // ---- Tokens recalc (existente) ----
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await sb
    .from('token_transactions')
    .select('patient_id')
    .gte('created_at', cutoff);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const uniquePatients = Array.from(new Set((data ?? []).map((r) => r.patient_id)));
  for (const pid of uniquePatients) {
    await recompute30dCapWithClient(sb, pid);
  }

  // ---- Trust tier recalc (novo, consolidado) ----
  let trustStats: Awaited<ReturnType<typeof recalcAllDoctors>> | { error: string };
  try {
    trustStats = await recalcAllDoctors(sb);
  } catch (err: unknown) {
    trustStats = { error: err instanceof Error ? err.message : String(err) };
  }

  // ---- Enrich nutriments_extra batch (consolidado, ~50 itens/noite) ----
  // Usa service-role client porque updates em food_library (is_public).
  let enrichStats: Awaited<ReturnType<typeof enrichNutrimentsBatch>> | { error: string };
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      enrichStats = { error: 'missing supabase service env' };
    } else {
      const svcSb = createServiceClient(url, key, { auth: { persistSession: false } });
      enrichStats = await enrichNutrimentsBatch(svcSb, { maxItems: 50, delayMs: 600 });
    }
  } catch (err: unknown) {
    enrichStats = { error: err instanceof Error ? err.message : String(err) };
  }

  return NextResponse.json(
    { ok: true, tokens_processed: uniquePatients.length, trust: trustStats, enrich: enrichStats },
    { status: 200 }
  );
}
