import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

/**
 * POST /api/me/memorias/[id]/archive
 *
 * Patient archive (esquece) própria memória. LGPD direito ao esquecimento.
 * RLS policy "memory_patient_self_archive" garante que só archive próprias.
 *
 * Não deleta — só seta archived_at=now() (audit preservado pro doctor).
 */
export async function POST(_req: Request, { params }: { params: Params }): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { id } = await params;
  const sbAny = untyped(sb);

  const { error } = await sbAny
    .from('apex_patient_memory')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
