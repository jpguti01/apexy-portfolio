// src/app/(admin)/saude/data/fetch-alerts.ts
import { createClient } from "@/lib/supabase/server";
import type { AlertItem } from "./types";

const MAX_ALERTS = 10;

export async function fetchAlerts(): Promise<AlertItem[]> {
  const supabase = await createClient();
  const alerts: AlertItem[] = [];
  const now = new Date();

  // 1. Convites de academia expirados (mais urgentes)
  const { data: expired } = await supabase
    .from("gym_owner_invites")
    .select("id, gym_id, owner_name, expires_at, claimed_at, gyms!inner(name)")
    .lt("expires_at", now.toISOString())
    .is("claimed_at", null)
    .order("expires_at", { ascending: true })
    .limit(5);

  type ExpRow = { id: string; gym_id: string; owner_name: string; expires_at: string; gyms: { name: string } | { name: string }[] };
  for (const row of (expired ?? []) as ExpRow[]) {
    const gymName = Array.isArray(row.gyms) ? row.gyms[0]?.name : row.gyms?.name;
    alerts.push({
      id: `invite_expired:${row.id}`,
      kind: "invite_expired",
      severity: "critical",
      title: `Convite de ${gymName} expirado`,
      context: `${row.owner_name} · expirou em ${new Date(row.expires_at).toLocaleDateString("pt-BR")}`,
      primaryCta: { label: "Reenviar convite", action: "resend_gym_invite", payload: { gymId: row.gym_id } },
      secondaryCta: { label: "Ver detalhes", href: "/admin/gyms" },
      createdAt: row.expires_at,
    });
  }

  // 2. Convites de academia vencendo nos próximos 3 dias
  const in3days = new Date(now.getTime() + 3 * 86400_000);
  const { data: soon } = await supabase
    .from("gym_owner_invites")
    .select("id, gym_id, owner_name, expires_at, claimed_at, gyms!inner(name)")
    .gte("expires_at", now.toISOString())
    .lt("expires_at", in3days.toISOString())
    .is("claimed_at", null)
    .order("expires_at", { ascending: true })
    .limit(5);

  for (const row of (soon ?? []) as ExpRow[]) {
    const gymName = Array.isArray(row.gyms) ? row.gyms[0]?.name : row.gyms?.name;
    const daysLeft = Math.max(0, Math.floor((new Date(row.expires_at).getTime() - now.getTime()) / 86400_000));
    alerts.push({
      id: `invite_expiring:${row.id}`,
      kind: "invite_expiring",
      severity: "warning",
      title: `Convite de ${gymName} vence em ${daysLeft}d`,
      context: `${row.owner_name} · expira ${new Date(row.expires_at).toLocaleDateString("pt-BR")}`,
      primaryCta: { label: "Reenviar agora", action: "resend_gym_invite", payload: { gymId: row.gym_id } },
      secondaryCta: { label: "Ver detalhes", href: "/admin/gyms" },
      createdAt: row.expires_at,
    });
  }

  // 3. Pagamentos vencidos
  const { data: overdue } = await supabase
    .from("payments")
    .select("id, amount, status, created_at, appointment_id, appointments!inner(patient_id, patients!inner(profile_id, profiles!inner(name)))")
    .eq("status", "overdue")
    .order("created_at", { ascending: false })
    .limit(5);

  type PaymentRow = {
    id: string;
    amount: number | null;
    status: string;
    created_at: string;
    appointments: { patient_id: string; patients: { profile_id: string; profiles: { name: string } } | Array<{ profile_id: string; profiles: { name: string } }> };
  };
  for (const row of (overdue ?? []) as unknown as PaymentRow[]) {
    const patients = Array.isArray(row.appointments.patients) ? row.appointments.patients[0] : row.appointments.patients;
    const patientName = patients?.profiles?.name ?? "Paciente";
    const amount = row.amount ? `R$ ${(row.amount).toFixed(2).replace(".", ",")}` : "R$ —";
    alerts.push({
      id: `payment_overdue:${row.id}`,
      kind: "payment_overdue",
      severity: "critical",
      title: `Pagamento vencido — ${patientName}`,
      context: `${amount} · vencido ${new Date(row.created_at).toLocaleDateString("pt-BR")}`,
      secondaryCta: { label: "Ver financeiro", href: "/financeiro" },
      createdAt: row.created_at,
    });
  }

  // 4. Pacientes sem check-in há 7+ dias (limitar pra evitar query custosa)
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400_000);
  const { data: recentCheckins } = await supabase
    .from("daily_checkins")
    .select("patient_id, date")
    .gte("date", sevenDaysAgo.toISOString().slice(0, 10));

  const activePatientIds = new Set((recentCheckins ?? []).map((c) => c.patient_id));

  const { data: allActivePatients } = await supabase
    .from("patients")
    .select("id, profile_id, profiles!inner(name)")
    .limit(50);

  type PatRow = { id: string; profile_id: string; profiles: { name: string } | Array<{ name: string }> };
  const inactivePatients = (allActivePatients ?? [])
    .filter((p) => !activePatientIds.has(p.id))
    .slice(0, 3);

  for (const p of inactivePatients as unknown as PatRow[]) {
    const profile = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
    alerts.push({
      id: `patient_inactive:${p.id}`,
      kind: "patient_inactive",
      severity: "warning",
      title: `${profile?.name ?? "Paciente"} sem check-in 7+ dias`,
      context: "Última atividade fora da janela de 7 dias",
      secondaryCta: { label: "Ver perfil", href: `/pacientes/${p.id}` },
      createdAt: sevenDaysAgo.toISOString(),
    });
  }

  // Ordem: critical > warning, depois mais recente
  alerts.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "critical" ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });

  return alerts.slice(0, MAX_ALERTS);
}
