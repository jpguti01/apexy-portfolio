// src/app/api/admin/trust/override/route.ts
//
// POST /api/admin/trust/override
// Force tier de um doctor com reason (audit). Auth: admin only.
// Body: { doctorId, tier, reason }

import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { notifyTierChange } from '@/lib/trust/notify-tier-change';
import type { Tier } from '@/lib/trust/types';

export const dynamic = 'force-dynamic';

const VALID_TIERS: ReadonlyArray<Tier> = ['unranked', 'bronze', 'silver', 'gold'];

export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();

  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { data: adminProfile } = await sb
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .single();
  if ((adminProfile as { role?: string } | null)?.role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  let body: { doctorId?: string; tier?: string; reason?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const { doctorId, tier, reason } = body;
  if (
    !doctorId ||
    !tier ||
    !VALID_TIERS.includes(tier as Tier) ||
    !reason ||
    typeof reason !== 'string' ||
    reason.trim().length === 0
  ) {
    return NextResponse.json(
      { error: 'invalid body — need doctorId, tier (valid), reason' },
      { status: 400 },
    );
  }

  const { data: doc } = await sb
    .from('doctors')
    .select('id, profile_id, trust_tier, trust_score_snapshot')
    .eq('id', doctorId)
    .single();
  if (!doc) {
    return NextResponse.json({ error: 'doctor not found' }, { status: 404 });
  }

  const docTyped = doc as unknown as {
    id: string;
    profile_id: string;
    trust_tier: Tier | null;
    trust_score_snapshot: Record<string, unknown> | null;
  };

  const fromTier = (docTyped.trust_tier ?? 'unranked') as Tier;
  const toTier = tier as Tier;

  if (fromTier === toTier) {
    return NextResponse.json({
      ok: true,
      changed: false,
      message: 'already at this tier',
    });
  }

  // Cast pra untyped: colunas trust_* e tabela doctor_trust_tier_history
  // ainda não foram regeneradas em types/database.ts (mesma estratégia
  // usada em src/lib/trust/recalc.ts e notify-tier-change.ts).
  const sbUntyped = sb as unknown as SupabaseClient;

  // Atualiza doctors
  const { error: updateErr } = await sbUntyped
    .from('doctors')
    .update({
      trust_tier: toTier,
      trust_tier_calculated_at: new Date().toISOString(),
      trust_evaluation_fail_streak: 0,
    })
    .eq('id', doctorId);
  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  // Audit history — para override admin, audit IS the value: silent drop não é aceitável.
  // doctors UPDATE já commitou; reportamos 500 pra alertar admin que linha de audit
  // ficou faltando (pode verificar/retentar manualmente).
  const { error: historyErr } = await sbUntyped
    .from('doctor_trust_tier_history')
    .insert({
      doctor_id: doctorId,
      from_tier: fromTier,
      to_tier: toTier,
      reason: `manual:admin — ${reason}`,
      snapshot: docTyped.trust_score_snapshot ?? {},
      changed_by_profile_id: (adminProfile as { id: string }).id,
    });
  if (historyErr) {
    console.error('[trust/override] history insert failed', historyErr);
    return NextResponse.json(
      { error: 'tier updated but audit insert failed: ' + historyErr.message },
      { status: 500 },
    );
  }

  // Notify (apenas em upgrade — função filtra internamente)
  await notifyTierChange({
    supabase: sb,
    doctorId: docTyped.id,
    doctorProfileId: docTyped.profile_id,
    fromTier,
    toTier,
    actorProfileId: (adminProfile as { id: string }).id,
  });

  return NextResponse.json({ ok: true, changed: true, fromTier, toTier });
}
