// src/app/api/admin/trust/recalc/[doctorId]/route.ts
//
// POST /api/admin/trust/recalc/[doctorId]
// Force recalc do trust tier de um doctor específico. Auth: admin only.

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { loadDoctorInputs } from '@/lib/trust/tier-inputs-loader';
import { evaluateTier } from '@/lib/trust/evaluate-tier';
import { recalcOneDoctor } from '@/lib/trust/recalc';
import type { Tier } from '@/lib/trust/types';

export const dynamic = 'force-dynamic';

type Params = Promise<{ doctorId: string }>;

export async function POST(
  _req: Request,
  { params }: { params: Params },
): Promise<NextResponse> {
  const { doctorId } = await params;
  const sb = await createClient();

  // Auth: admin only
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { data: profile } = await sb
    .from('profiles')
    .select('role')
    .eq('user_id', user.id)
    .single();
  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  // Carrega doctor
  const { data: doc, error: docErr } = await sb
    .from('doctors')
    .select('id, profile_id, trust_tier, trust_evaluation_fail_streak')
    .eq('id', doctorId)
    .single();

  if (docErr || !doc) {
    return NextResponse.json({ error: 'doctor not found' }, { status: 404 });
  }

  // Lê flag de tutoriais
  const { data: flagRow } = await sb
    .from('feature_flags')
    .select('enabled_globally')
    .eq('key', 'tutorials_required_for_bronze')
    .maybeSingle();
  const tutorialsRequiredForBronze =
    (flagRow as { enabled_globally?: boolean } | null)?.enabled_globally ?? false;

  // Avalia + recalc
  const docTyped = doc as unknown as {
    id: string;
    profile_id: string;
    trust_tier: Tier | null;
    trust_evaluation_fail_streak: number | null;
  };

  const inputs = await loadDoctorInputs(sb, doctorId);
  const evaluated = evaluateTier(inputs, { tutorialsRequiredForBronze });
  const result = await recalcOneDoctor({
    supabase: sb,
    currentDoctor: {
      id: docTyped.id,
      profile_id: docTyped.profile_id,
      trust_tier: (docTyped.trust_tier ?? 'unranked') as Tier,
      trust_evaluation_fail_streak: docTyped.trust_evaluation_fail_streak ?? 0,
    },
    evaluatedTier: evaluated.tier,
    snapshot: evaluated.snapshot,
  });

  return NextResponse.json({
    ok: true,
    tier: result.newTier,
    changed: result.changed,
    snapshot: evaluated.snapshot,
    missingForNext: evaluated.missingForNext,
  });
}
