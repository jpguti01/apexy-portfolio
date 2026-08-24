// src/app/api/tokens/spend/route.ts
//
// POST endpoint para o cliente debitar tokens ao consumir features.
// Não chamado diretamente por UI — é o ponto de integração para os
// providers de feature (nutri chat, photo meal, plan regen) trocarem
// tokens por uso. O front decide quando chamar.

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { spendTokensWithClient } from '@/lib/tokens';

const Body = z.object({
  feature: z.enum(['nutri_msg', 'photo_meal', 'plan_regen']),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  const sb = await createClient();

  // 1. Auth
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  // 2. Resolve patient_id (auth.uid → profile → patient)
  const { data: profile } = await sb
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!profile) {
    return NextResponse.json({ error: 'no_profile' }, { status: 404 });
  }

  const { data: patient } = await sb
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!patient) {
    return NextResponse.json({ error: 'no_patient' }, { status: 404 });
  }

  // 3. Parse body — Zod garante 400 em qualquer payload malformado
  let parsed: z.infer<typeof Body>;
  try {
    const json: unknown = await req.json();
    parsed = Body.parse(json);
  } catch {
    return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  }

  // 4. Spend
  const result = await spendTokensWithClient(sb, patient.id, parsed.feature);

  if (result.ok) {
    return NextResponse.json(
      {
        ok: true,
        cost: result.cost,
        balance_after: result.balance_after,
      },
      { status: 200 }
    );
  }

  // 5. Map de razões → status code
  if (result.reason === 'insufficient') {
    return NextResponse.json(
      { error: 'insufficient_tokens', cost: result.cost },
      { status: 402 }
    );
  }
  if (result.reason === 'unknown_feature') {
    return NextResponse.json({ error: 'invalid_feature' }, { status: 400 });
  }
  return NextResponse.json({ error: 'spend_failed' }, { status: 500 });
}
