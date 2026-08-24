import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { resolveCurrentDoctorId } from '@/lib/academy/ownership';

export const dynamic = 'force-dynamic';

/**
 * GET /api/agents/memorias-conflitos
 *
 * Lista resoluções de conflito do doctor (não revertidas), com snapshot da
 * memória archived + memória nova pra UI mostrar lado-a-lado.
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
  if (!doctorId) return NextResponse.json({ conflicts: [] });

  const sbAny = untyped(sb);

  type Row = {
    id: string;
    patient_id: string;
    archived_memory_id: string;
    new_memory_id: string;
    resolution_kind: string;
    reason: string;
    resolver_confidence: number | null;
    created_at: string;
  };
  const { data } = await sbAny
    .from('apex_memory_conflicts')
    .select('id, patient_id, archived_memory_id, new_memory_id, resolution_kind, reason, resolver_confidence, created_at')
    .eq('doctor_id', doctorId)
    .is('reverted_at', null)
    .order('created_at', { ascending: false })
    .limit(100);

  const rows = (data as Row[] | null) ?? [];
  if (rows.length === 0) return NextResponse.json({ conflicts: [] });

  const memoryIds = [...new Set([
    ...rows.map((r) => r.archived_memory_id),
    ...rows.map((r) => r.new_memory_id),
  ])];

  type MemRow = { id: string; kind: string; content: string; created_at: string };
  const { data: mems } = await sbAny
    .from('apex_patient_memory')
    .select('id, kind, content, created_at')
    .in('id', memoryIds);
  const memMap = new Map<string, MemRow>(
    ((mems as MemRow[] | null) ?? []).map((m) => [m.id, m]),
  );

  const patientIds = [...new Set(rows.map((r) => r.patient_id))];
  let nameMap = new Map<string, string | null>();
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

  return NextResponse.json({
    conflicts: rows.map((r) => ({
      id: r.id,
      patient_id: r.patient_id,
      patient_name: nameMap.get(r.patient_id) ?? null,
      archived_memory: memMap.get(r.archived_memory_id) ?? null,
      new_memory: memMap.get(r.new_memory_id) ?? null,
      resolution_kind: r.resolution_kind,
      reason: r.reason,
      confidence: r.resolver_confidence,
      created_at: r.created_at,
    })),
  });
}
