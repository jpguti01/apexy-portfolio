// src/app/api/admin/tokens/route.ts
//
// POST /api/admin/tokens — admin grant/revoke manual de tokens.
//
// Garantias:
//   - 401 sem sessão
//   - 403 se role !== 'admin'
//   - 400 se Zod rejeita (delta=0, missing, etc.)
//   - 200 com `{ ok, balance_after }` em sucesso
// Inserts em token_transactions (audit) e atualiza patients.tokens_balance
// no mesmo handler (sequencial; idealmente RPC atômica em produção).

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import type { Json } from '@/types/database';

const Body = z.object({
  patient_id: z.string().uuid(),
  delta: z
    .number()
    .int()
    .refine((n) => n !== 0, { message: 'delta_must_be_nonzero' }),
  reason_note: z.string().min(5).max(500),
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

  // 2. Role check
  const { data: profile } = await sb
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .maybeSingle();
  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  // 3. Parse body
  let parsed: z.infer<typeof Body>;
  try {
    const json: unknown = await req.json();
    parsed = Body.parse(json);
  } catch {
    return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  }

  // 4. Lookup current balance — usado para o newBalance e para 404
  const { data: patient } = await sb
    .from('patients')
    .select('tokens_balance')
    .eq('id', parsed.patient_id)
    .maybeSingle();
  if (!patient) {
    return NextResponse.json({ error: 'patient_not_found' }, { status: 404 });
  }

  const currentBalance = patient.tokens_balance ?? 0;
  const newBalance = currentBalance + parsed.delta;

  // 5. Audit transaction
  const { error: txErr } = await sb.from('token_transactions').insert({
    patient_id: parsed.patient_id,
    delta: parsed.delta,
    reason: parsed.delta > 0 ? 'admin_grant' : 'admin_revoke',
    source_kind: 'admin',
    source_id: profile.id,
    meta_json: { note: parsed.reason_note } as Json,
  });
  if (txErr) {
    return NextResponse.json({ error: 'tx_insert_failed' }, { status: 500 });
  }

  // 6. Update balance
  const { error: updErr } = await sb
    .from('patients')
    .update({ tokens_balance: newBalance })
    .eq('id', parsed.patient_id);
  if (updErr) {
    return NextResponse.json({ error: 'balance_update_failed' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, balance_after: newBalance }, { status: 200 });
}
