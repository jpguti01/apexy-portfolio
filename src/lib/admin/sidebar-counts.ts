import { createClient } from "@/lib/supabase/server";

export interface SidebarCounts {
  /** Número de academias ativas. Se 0, esconde o item "Academias" do menu. */
  gymsActive: number;
  /** Convites de academia expirados ou vencendo nos próximos 3 dias. */
  gymInviteAlerts: number;
  /** Pagamentos com status='overdue'. */
  paymentsOverdue: number;
  /** Soma em BRL de pagamentos vencidos (mostrado no badge do Financeiro). */
  paymentsOverdueAmount: number;
  /** Feedbacks não respondidos há mais de 3 dias. */
  feedbacksPending: number;
  /** Reports abertos (status='open' / status diferente de resolved/closed). */
  reportsOpen: number;
  /** Consultas confirmadas/aguardando-pagamento marcadas pra hoje (any doctor — admin view). */
  appointmentsToday: number;
  /** Pacientes criados nos últimos 7 dias. */
  patientsNewThisWeek: number;
  /** Pulse "live" — pacientes que fizeram check-in nas últimas 2h (sinal de atividade). */
  pulseLiveActivity: number;
}

const ZERO: SidebarCounts = {
  gymsActive: 0,
  gymInviteAlerts: 0,
  paymentsOverdue: 0,
  paymentsOverdueAmount: 0,
  feedbacksPending: 0,
  reportsOpen: 0,
  appointmentsToday: 0,
  patientsNewThisWeek: 0,
  pulseLiveActivity: 0,
};

/**
 * Busca contagens leves pra dar vida à sidebar (badges e hide-when-empty).
 *
 * Roda em paralelo em uma única função do layout do admin — toda navegação
 * dispara uma vez. Tolerante a falhas: se uma fonte não retornar, vira 0.
 */
export async function fetchSidebarCounts(): Promise<SidebarCounts> {
  const supabase = await createClient();
  const now = new Date();
  const threeDaysFromNow = new Date(now.getTime() + 3 * 86400_000).toISOString();
  const threeDaysAgo = new Date(now.getTime() - 3 * 86400_000).toISOString();

  const today = now.toISOString().slice(0, 10);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400_000).toISOString();
  const twoHoursAgo = new Date(now.getTime() - 2 * 3600_000).toISOString();

  const [
    gyms,
    inviteAlertsRes,
    overdueRes,
    feedbacksRes,
    todaySlots,
    patientsNewRes,
    pulseLiveRes,
  ] = await Promise.all([
    supabase
      .from("gyms")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("gym_owner_invites")
      .select("id", { count: "exact", head: true })
      .lt("expires_at", threeDaysFromNow)
      .is("claimed_at", null),
    supabase
      .from("payments")
      .select("amount", { count: "exact" })
      .eq("status", "overdue"),
    supabase
      .from("feedbacks")
      .select("id", { count: "exact", head: true })
      .is("reviewed_at", null)
      .lt("created_at", threeDaysAgo),
    supabase
      .from("available_slots")
      .select("id")
      .eq("date", today),
    supabase
      .from("patients")
      .select("id", { count: "exact", head: true })
      .gte("created_at", sevenDaysAgo),
    supabase
      .from("daily_checkins")
      .select("patient_id", { count: "exact", head: true })
      .gte("created_at", twoHoursAgo),
  ]);

  // Step 2: count appointments tied to today's slots (avoids missing date column on appointments).
  const todaySlotIds = (todaySlots.data ?? []).map((s) => s.id);
  let appointmentsTodayCount = 0;
  if (todaySlotIds.length > 0) {
    const { count } = await supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .in("slot_id", todaySlotIds)
      .in("status", ["confirmed", "aguardando_pagamento"]);
    appointmentsTodayCount = count ?? 0;
  }

  const paymentsOverdueAmount = (overdueRes.data ?? []).reduce(
    (acc, row) => acc + (typeof row.amount === "number" ? row.amount : 0),
    0,
  );

  return {
    ...ZERO,
    gymsActive: gyms.count ?? 0,
    gymInviteAlerts: inviteAlertsRes.count ?? 0,
    paymentsOverdue: overdueRes.count ?? 0,
    paymentsOverdueAmount,
    feedbacksPending: feedbacksRes.count ?? 0,
    reportsOpen: 0,
    appointmentsToday: appointmentsTodayCount,
    patientsNewThisWeek: patientsNewRes.count ?? 0,
    pulseLiveActivity: pulseLiveRes.count ?? 0,
  };
}
