import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { resolveCurrentDoctorId } from '@/lib/academy/ownership';
import { Brain, Sparkles } from 'lucide-react';
import { MemoriasTabs } from './_components/memorias-tabs';
import type { PendingMemory } from './_components/memories-queue';
import type { ConflictRow } from './_components/conflicts-queue';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<{ tab?: string }>;

const KIND_LABELS: Record<string, { label: string }> = {
  preferencia: { label: 'Preferência' },
  contraindicacao: { label: 'Contraindicação' },
  recomendacao_passada: { label: 'Recomendação anterior' },
  observacao_clinica: { label: 'Observação clínica' },
  meta_paciente: { label: 'Meta' },
};

const RESOLUTION_LABELS: Record<string, { label: string; color: string }> = {
  contradiction: { label: 'Contradição', color: 'text-red-400' },
  update: { label: 'Atualização', color: 'text-amber-400' },
  superseded: { label: 'Concluída', color: 'text-brand-primary' },
};

export default async function MemoriasPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const tab = sp.tab === 'conflitos' ? 'conflitos' : 'pendentes';

  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  const role = (profile as { role?: string } | null)?.role;
  if (role !== 'doctor' && role !== 'admin') redirect('/dashboard');

  const doctorId = await resolveCurrentDoctorId(sb, user.id);
  if (!doctorId) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <h1 className="font-syne text-2xl font-bold mb-3">Memórias do Apex</h1>
        <p className="text-sm text-text-muted">Você precisa ter um perfil de profissional configurado.</p>
      </main>
    );
  }

  const sbAny = untyped(sb);

  // Pendentes
  type PendRow = {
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
  const { data: pendData } = await sbAny
    .from('apex_patient_memory')
    .select('id, patient_id, kind, content, tags, importance, source_message, extraction_confidence, extraction_model, created_at')
    .eq('doctor_id', doctorId)
    .eq('review_status', 'pending')
    .is('archived_at', null)
    .order('created_at', { ascending: false })
    .limit(100);
  const pendRows = (pendData as PendRow[] | null) ?? [];

  // Conflitos
  type ConflictRowRaw = {
    id: string;
    patient_id: string;
    archived_memory_id: string;
    new_memory_id: string;
    resolution_kind: string;
    reason: string;
    resolver_confidence: number | null;
    created_at: string;
  };
  const { data: confData } = await sbAny
    .from('apex_memory_conflicts')
    .select('id, patient_id, archived_memory_id, new_memory_id, resolution_kind, reason, resolver_confidence, created_at')
    .eq('doctor_id', doctorId)
    .is('reverted_at', null)
    .order('created_at', { ascending: false })
    .limit(100);
  const confRows = (confData as ConflictRowRaw[] | null) ?? [];

  // Patient names + memory snapshots
  const allPatientIds = [...new Set([
    ...pendRows.map((r) => r.patient_id),
    ...confRows.map((r) => r.patient_id),
  ])];
  const memorySnapIds = [...new Set([
    ...confRows.map((r) => r.archived_memory_id),
    ...confRows.map((r) => r.new_memory_id),
  ])];

  let nameMap = new Map<string, string | null>();
  if (allPatientIds.length > 0) {
    const patRes = await sbAny.from('patients').select('id, profile_id').in('id', allPatientIds);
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

  type MemSnap = { id: string; kind: string; content: string; created_at: string };
  let memMap = new Map<string, MemSnap>();
  if (memorySnapIds.length > 0) {
    const memRes = await sbAny.from('apex_patient_memory')
      .select('id, kind, content, created_at')
      .in('id', memorySnapIds);
    const mems = (memRes.data as MemSnap[] | null) ?? [];
    memMap = new Map(mems.map((m) => [m.id, m]));
  }

  const memorias: PendingMemory[] = pendRows.map((r) => ({
    id: r.id,
    patient_id: r.patient_id,
    patient_name: nameMap.get(r.patient_id) ?? null,
    kind: r.kind,
    content: r.content,
    tags: r.tags,
    importance: r.importance,
    source_message: r.source_message,
    confidence: r.extraction_confidence,
    created_at: r.created_at,
  }));

  const conflitos: ConflictRow[] = confRows.map((r) => {
    const archived = memMap.get(r.archived_memory_id);
    const novel = memMap.get(r.new_memory_id);
    return {
      id: r.id,
      patient_name: nameMap.get(r.patient_id) ?? null,
      archived_content: archived?.content ?? '(removido)',
      archived_kind: archived?.kind ?? '',
      archived_created_at: archived?.created_at ?? '',
      new_content: novel?.content ?? '(removido)',
      new_kind: novel?.kind ?? '',
      new_created_at: novel?.created_at ?? '',
      resolution_kind: r.resolution_kind,
      reason: r.reason,
      confidence: r.resolver_confidence,
      created_at: r.created_at,
    };
  });

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <header className="space-y-1">
        <h1 className="font-syne text-3xl font-bold flex items-center gap-2">
          <Brain className="size-6 text-brand-primary" /> Memórias do Apex
        </h1>
        <p className="text-sm text-text-muted">
          Fatos que o Apex acumula em conversas. Aprove os pendentes, ou reverta uma resolução de conflito se errou.
        </p>
      </header>

      <MemoriasTabs
        active={tab}
        pendentesCount={memorias.length}
        conflitosCount={conflitos.length}
        memorias={memorias}
        conflitos={conflitos}
        kindLabels={KIND_LABELS}
        resolutionLabels={RESOLUTION_LABELS}
      />

      {memorias.length === 0 && conflitos.length === 0 && (
        <div className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-8 text-center space-y-2">
          <Sparkles className="size-12 text-text-muted/40 mx-auto" />
          <p className="text-sm text-text-muted">Tudo limpo por aqui. Apex aprovou todas as memórias relevantes (≥85% confiança) e não detectou conflitos recentes.</p>
        </div>
      )}
    </main>
  );
}
