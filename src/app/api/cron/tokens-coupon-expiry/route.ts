// src/app/api/cron/tokens-coupon-expiry/route.ts
//
// Cron diário (07:00 UTC) — marca como `used_at` (efetivamente expirados)
// os `milestone_claims` cujo `expires_at` passou e que ainda não foram
// usados. Bloqueia uso futuro do cupom sem mudar o histórico de claim.

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isAuthorizedCronRequest } from '@/lib/security/cron-auth';

function isAuthorized(req: Request): boolean {
  return isAuthorizedCronRequest(req);
}

export async function GET(req: Request): Promise<NextResponse> {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const sb = await createClient();
  const now = new Date().toISOString();

  const { data, error } = await sb
    .from('milestone_claims')
    .update({ used_at: now })
    .lt('expires_at', now)
    .is('used_at', null)
    .select('id');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { ok: true, expired: data?.length ?? 0 },
    { status: 200 }
  );
}
