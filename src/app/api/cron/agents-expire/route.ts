// Cron que marca approvals 'pending' expiradas (> expires_at) como 'failed'.
// Vercel cron entry em vercel.json roda 1x/dia.

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

function isCronRequest(req: Request): boolean {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '');
  return !!process.env.CRON_SECRET && secret === process.env.CRON_SECRET;
}

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(req: Request): Promise<NextResponse> {
  if (!isCronRequest(req)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const nowIso = new Date().toISOString();

  type Row = { id: string };
  const sbAny = supabase as unknown as {
    from: (t: string) => {
      update: (d: Record<string, unknown>) => {
        eq: (col: string, val: unknown) => {
          lt: (col: string, val: unknown) => {
            select: (c: string) => Promise<{ data: Row[] | null; error: { message: string } | null }>;
          };
        };
      };
    };
  };

  const { data, error } = await sbAny
    .from('agent_approvals')
    .update({
      status: 'failed',
      send_error: 'expired',
    })
    .eq('status', 'pending')
    .lt('expires_at', nowIso)
    .select('id');

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    expired: (data ?? []).length,
  });
}
