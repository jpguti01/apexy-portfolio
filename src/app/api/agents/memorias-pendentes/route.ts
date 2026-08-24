import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { resolveCurrentDoctorId } from '@/lib/academy/ownership';

export const dynamic = 'force-dynamic';

/**
 * GET /api/agents/memorias-pendentes
 *
 * Doctor lista próprias memórias auto-extracted aguardando review.
 * (review_status = 'pending')
 */
export async function GET(): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  const role = (profile as { role?: string } | null)?.role;
  if (role !== 'doctor' && role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const doctorId = await resolveCurrentDoctorId(sb, user.id);
  if (!doctorId) return NextResponse.json({ memories: [] });

  const sbAny = untyped(sb);

  type Row = {
    id: string;
    patient_id: string;
    kind: string;
    content: string;
    tags: string[];
    importance: number;
    source_message: string | null;
    extraction_confidence: number | null;
    extraction_model: string | null;
    created_at: string;
  };
  const { data } = await sbAny
    .from('apex_patient_memory')
    .select('id, patient_id, kind, content, tags, importance, source_message, extraction_confidence, extraction_model, created_at')
    .eq('doctor_id', doctorId)
    .eq('review_status', 'pending')
    .is('archived_at', null)
    .order('created_at', { ascending: false })
    .limit(100);

  const rows = (data as Row[] | null) ?? [];
  const patientIds = [...new Set(rows.map((r) => r.patient_id))];

  // Resolve patient names via profile join
  let nameMap = new Map<string, string | null>();
  if (patientIds.length > 0) {
    const patRes = await sbAny.from('patients').select('id, profile_id').in('id', patientIds);
    const patients = (patRes.data as { id: string; profile_id: string }[] | null) ?? [];
    const profileIds = patients.map((p) => p.profile_id);
    if (profileIds.length > 0) {
      const profRes = await sbAny.from('profiles').select('id, name').in('id', profileIds);
      const profMap = new Map<string, string | null>(
        ((profRes.data as { id: string; name: string | null }[] | null) ?? []).map((p) => [p.id, p.name]),
      );
      nameMap = new Map(patients.map((p) => [p.id, profMap.get(p.profile_id) ?? null]));
    }
  }

  return NextResponse.json({
    memories: rows.map((r) => ({
      id: r.id,
      patient_id: r.patient_id,
      patient_name: nameMap.get(r.patient_id) ?? null,
      kind: r.kind,
      content: r.content,
      tags: r.tags,
      importance: r.importance,
      source_message: r.source_message,
      confidence: r.extraction_confidence,
      model: r.extraction_model,
      created_at: r.created_at,
    })),
  });
}
