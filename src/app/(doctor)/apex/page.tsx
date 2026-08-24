import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { ApexChat } from "@/components/doctor/apex-chat";
import { AdminApexFullPage } from "@/components/apex/admin-apex-full-page";

type LeadEntry = { id: string; name: string; avatarUrl: string | null };
type PaymentEntry = { id: string; amount_brl: string; patient_name: string; patient_avatar_url: string | null; status: string; age_days: number };
type ApexEntityRef = { type: 'patient' | 'lead' | 'payment'; id: string };
type ApexMode = 'patient' | 'lead' | 'cfo' | 'autofill';

interface PageProps {
  searchParams: Promise<{ entity_ref?: string; apex_mode?: string }>;
}

function parseEntityRefParam(raw?: string): ApexEntityRef | null {
  if (!raw) return null;
  const sep = raw.indexOf(":");
  if (sep === -1) return null;
  const type = raw.slice(0, sep);
  const id = raw.slice(sep + 1);
  if (type !== 'patient' && type !== 'lead' && type !== 'payment') return null;
  if (!id) return null;
  return { type, id };
}

function parseApexModeParam(raw?: string): ApexMode | null {
  if (raw === 'patient' || raw === 'lead' || raw === 'cfo' || raw === 'autofill') return raw;
  return null;
}

async function fetchPaymentsForDoctor(
  supabase: Awaited<ReturnType<typeof createClient>>,
  doctorId: string,
): Promise<PaymentEntry[]> {
  const sixtyDaysAgo = new Date(Date.now() - 60 * 86_400_000).toISOString();
  const { data } = await supabase.from("payments")
    .select(`id, amount, status, created_at,
             appointments!payments_appointment_id_fkey (
               doctor_id,
               patients!appointments_patient_id_fkey (
                 profiles!patients_profile_id_fkey (name, avatar_url)
               )
             )`)
    .in("status", ["pending", "overdue"])
    .gte("created_at", sixtyDaysAgo)
    .order("created_at", { ascending: false })
    .limit(50);

  const result: PaymentEntry[] = [];
  for (const p of data ?? []) {
    const appt = Array.isArray(p.appointments) ? p.appointments[0] : p.appointments;
    if (!appt || appt.doctor_id !== doctorId) continue;
    const patient = appt.patients ? (Array.isArray(appt.patients) ? appt.patients[0] : appt.patients) : null;
    const prof = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
    const ageDays = Math.floor((Date.now() - new Date(p.created_at).getTime()) / 86_400_000);
    result.push({
      id: p.id,
      amount_brl: (p.amount / 100).toFixed(2),
      patient_name: (prof as { name?: string } | null)?.name ?? "Paciente",
      patient_avatar_url: (prof as { avatar_url?: string | null } | null)?.avatar_url ?? null,
      status: p.status,
      age_days: ageDays,
    });
  }
  return result;
}

async function fetchLeadsForDoctor(
  supabase: Awaited<ReturnType<typeof createClient>>,
  doctorId: string,
): Promise<LeadEntry[]> {
  // Pipeline leads (appointments com status pre/aguardando) do doctor
  const { data: pipelineAppts } = await supabase
    .from("appointments")
    .select(`patient_id, patients!appointments_patient_id_fkey (id, profiles!patients_profile_id_fkey (name, avatar_url))`)
    .eq("doctor_id", doctorId)
    .in("status", ["pre_reservado", "aguardando_pagamento"])
    .limit(50);

  const pipelinePatientIds = new Set<string>();
  const fromPipeline: LeadEntry[] = [];
  for (const a of pipelineAppts ?? []) {
    const p = Array.isArray(a.patients) ? a.patients[0] : a.patients;
    if (!p) continue;
    if (pipelinePatientIds.has(p.id)) continue;
    pipelinePatientIds.add(p.id);
    const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
    fromPipeline.push({
      id: p.id,
      name: (prof as { name?: string } | null)?.name ?? "Lead sem nome",
      avatarUrl: (prof as { avatar_url?: string | null } | null)?.avatar_url ?? null,
    });
  }

  // Raw leads (patients atribuídos ao doctor SEM appointment)
  const { data: assignedPatients } = await supabase
    .from("patients")
    .select(`id, profiles!patients_profile_id_fkey (name, avatar_url)`)
    .eq("assigned_doctor_id", doctorId)
    .limit(100);

  const fromRaw: LeadEntry[] = [];
  for (const p of assignedPatients ?? []) {
    if (pipelinePatientIds.has(p.id)) continue;
    const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
    fromRaw.push({
      id: p.id,
      name: (prof as { name?: string } | null)?.name ?? "Lead sem nome",
      avatarUrl: (prof as { avatar_url?: string | null } | null)?.avatar_url ?? null,
    });
  }

  // Filtra raw leads que na verdade são pacientes confirmed
  const rawIds = fromRaw.map((l) => l.id);
  if (rawIds.length > 0) {
    const { data: confirmedAppts } = await supabase
      .from("appointments")
      .select("patient_id")
      .in("patient_id", rawIds)
      .eq("status", "confirmed");
    const confirmedSet = new Set((confirmedAppts ?? []).map((a) => a.patient_id));
    return [
      ...fromPipeline,
      ...fromRaw.filter((l) => !confirmedSet.has(l.id)),
    ].slice(0, 100);
  }

  return [...fromPipeline, ...fromRaw].slice(0, 100);
}

export default async function ApexPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const initialEntityRef = parseEntityRefParam(params.entity_ref);
  const initialMode = parseApexModeParam(params.apex_mode);
  const { profile } = await requirePortal("doctor");

  // /apex eh role-aware:
  // - admin (Joao): chat Apex Admin EXCLUSIVO dele (apex_mode='admin',
  //   isolated via profile_id no apex_audit). Sem acesso a dados de
  //   pacientes/leads/payments de qualquer doctor.
  // - doctor: ApexChat multi-domain (Paciente/Lead/CFO/Autofill) com
  //   contexto dos seus proprios pacientes/leads/payments.
  if (profile.role === "admin") {
    return <AdminApexFullPage adminName={profile.name} />;
  }

  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from("doctors").select("id").eq("profile_id", profile.id).maybeSingle();

  // Pacientes "confirmed" — patients com pelo menos uma appointment confirmed
  const { data: confirmedAppts } = doctor?.id
    ? await supabase.from("appointments")
        .select("patient_id")
        .eq("doctor_id", doctor.id)
        .eq("status", "confirmed")
    : { data: [] };

  const confirmedPatientIds = Array.from(new Set((confirmedAppts ?? []).map((a) => a.patient_id)));

  const { data: patients } = confirmedPatientIds.length > 0
    ? await supabase.from("patients")
        .select("id, profiles(name, avatar_url)")
        .in("id", confirmedPatientIds)
        .order("id")
    : { data: [] };

  const patientList = (patients ?? []).map((p) => ({
    id: p.id as string,
    name: (p.profiles as { name: string } | null)?.name ?? "Paciente",
    avatarUrl: (p.profiles as { avatar_url?: string | null } | null)?.avatar_url ?? null,
  }));

  const leadList = doctor?.id ? await fetchLeadsForDoctor(supabase, doctor.id) : [];
  const paymentList = doctor?.id ? await fetchPaymentsForDoctor(supabase, doctor.id) : [];

  return (
    // Negativa os paddings do <main> do DoctorShell pra ocupar exatamente o
    // espaço entre o topbar e o fim da viewport. A altura precisa considerar
    // o padding-top do main (que nao é cancelavel via margin negativa porque
    // a posição do top da child fica AINDA abaixo dele).
    //
    // Mobile: parent.pt-4 (1rem) + child.mt-5 (1.25rem) = 2.25rem cancelados
    //   por -mt-9 (-2.25rem). Child começa direto abaixo do topbar (4rem).
    //   Altura util: 100dvh - 4rem.
    //
    // Desktop (lg): parent.lg:py-8 (2rem top) — mt-5 vira lg:mt-0 (zero).
    //   lg:mt-0 sobrescreve -mt-9 (nao tem efeito). Child começa em 6rem
    //   (topbar 4rem + main pt 2rem). Altura util: 100dvh - 6rem.
    //
    // Margins -mx + lg:-mx-8 cancelam padding horizontal; -mb-28 + lg:-mb-8
    // cancelam padding bottom (e o overflow-hidden contem qualquer excesso).
    <div
      data-design="2.0"
      className="-mt-9 -mx-4 -mb-28 sm:-mx-6 lg:mt-0 lg:-mx-8 lg:-mb-8 h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-6rem)] flex flex-col bg-background overflow-hidden"
    >
      <ApexChat
        patients={patientList}
        leads={leadList}
        payments={paymentList}
        initialEntityRef={initialEntityRef ?? undefined}
        initialMode={initialMode ?? undefined}
      />
    </div>
  );
}
