import type { ApexUserContext, SupabaseAdminClient } from "../types";

export async function buildLeadContext(
  patientId: string,
  user: ApexUserContext,
  supabase: SupabaseAdminClient,
): Promise<string | null> {
  const { data: patient } = await supabase.from("patients")
    .select(`id, goal, current_weight_kg, height_cm, assigned_doctor_id,
             profiles!patients_profile_id_fkey (name, phone)`)
    .eq("id", patientId).single();

  if (!patient) return null;
  if (user.role === "doctor" && user.doctorId && patient.assigned_doctor_id !== user.doctorId) return null;

  const { data: lastAppt } = await supabase.from("appointments")
    .select("status, type, created_at")
    .eq("patient_id", patientId)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();

  const { data: notes } = await supabase.from("lead_notes")
    .select("note, created_at, source")
    .eq("patient_id", patientId)
    .order("created_at", { ascending: false }).limit(3);

  const today = new Date().toISOString();
  const { data: followups } = await supabase.from("lead_followups")
    .select("due_at, note, status")
    .eq("patient_id", patientId)
    .eq("status", "pending")
    .gte("due_at", today)
    .order("due_at", { ascending: true }).limit(5);

  const prof = Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles;
  const name = (prof as { name?: string } | null)?.name ?? "Lead";
  const phone = (prof as { phone?: string } | null)?.phone ?? "(sem telefone)";
  const stage = !lastAppt ? "raw"
    : lastAppt.status === "pre_reservado" ? "pre_reservado"
    : lastAppt.status === "aguardando_pagamento" ? "aguardando_pagamento"
    : "outros";

  const lines: string[] = [
    `# Contexto do lead`,
    `- ID: ${patientId}`,
    `- Nome: ${name}`,
    `- Telefone: ${phone}`,
    patient.goal ? `- Objetivo: ${patient.goal}` : "",
    `- Stage: ${stage}`,
  ];
  if (lastAppt) lines.push(`- Última appointment: ${lastAppt.type} · ${lastAppt.status} · ${lastAppt.created_at}`);
  if (notes && notes.length > 0) {
    lines.push(`- Notas recentes (${notes.length}):`);
    for (const n of notes) lines.push(`  · ${n.created_at}: ${n.note.slice(0, 200)}`);
  }
  if (followups && followups.length > 0) {
    lines.push(`- Follow-ups pendentes (${followups.length}):`);
    for (const f of followups) lines.push(`  · ${f.due_at}: ${f.note ?? '(sem nota)'}`);
  }
  return lines.filter(Boolean).join("\n");
}
