import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';

export const dynamic = 'force-dynamic';

/**
 * GET /api/me/memorias
 *
 * Patient lista próprias memórias approved (apex_patient_memory).
 * Privacy-first: NÃO retorna source_message, doctor_id, created_by, extraction_model.
 * RLS policy "memory_patient_self_select" filtra automático.
 */
export async function GET(): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const sbAny = untyped(sb);
  type Row = {
    id: string;
    kind: string;
    content: string;
    tags: string[];
    importance: number;
    created_at: string;
  };
  const { data } = await sbAny
    .from('apex_patient_memory')
    .select('id, kind, content, tags, importance, created_at')
    .order('importance', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(200);

  return NextResponse.json({
    memories: (data as Row[] | null) ?? [],
  });
}
