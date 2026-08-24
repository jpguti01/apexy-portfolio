// src/app/(admin)/saude/data/fetch-pulse.ts
import { createClient } from "@/lib/supabase/server";
import type { PulseKpi } from "./types";

function statusFromThresholds(
  value: number,
  healthy: number,
  warning: number,
): PulseKpi["status"] {
  if (value >= healthy) return "healthy";
  if (value >= warning) return "warning";
  return "alert";
}

export async function fetchPulse(): Promise<PulseKpi[]> {
  const supabase = await createClient();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400_000).toISOString().slice(0, 10);
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 86400_000).toISOString().slice(0, 10);

  const [activeNow, activePrev, paid, gymsActive] = await Promise.all([
    supabase
      .from("daily_checkins")
      .select("patient_id", { count: "exact", head: false })
      .gte("date", sevenDaysAgo),
    supabase
      .from("daily_checkins")
      .select("patient_id", { count: "exact", head: false })
      .gte("date", fourteenDaysAgo)
      .lt("date", sevenDaysAgo),
    supabase
      .from("payments")
      .select("amount")
      .eq("status", "paid")
      .gte("paid_at", startOfMonth),
    supabase.from("gyms").select("id", { count: "exact", head: true }).eq("status", "active"),
  ]);

  const activeCount = new Set((activeNow.data ?? []).map((c) => c.patient_id)).size;
  const activePrevCount = new Set((activePrev.data ?? []).map((c) => c.patient_id)).size;
  const mrr = (paid.data ?? []).reduce((acc, p) => acc + (p.amount ?? 0), 0);
  const gymsCount = gymsActive.count ?? 0;

  const deltaPatients = activeCount - activePrevCount;
  const deltaPatientsLabel =
    deltaPatients === 0
      ? "= vs semana passada"
      : `${deltaPatients > 0 ? "+" : ""}${deltaPatients} vs semana passada`;

  return [
    {
      id: "active_patients",
      label: "Pacientes ativos (7d)",
      value: String(activeCount),
      delta: deltaPatientsLabel,
      status: statusFromThresholds(activeCount, 10, 5),
      href: "/pacientes",
    },
    {
      id: "mrr",
      label: "Receita do mês",
      value: `R$ ${mrr.toFixed(2).replace(".", ",")}`,
      status: mrr > 2000 ? "healthy" : mrr > 500 ? "warning" : "alert",
      href: "/financeiro",
    },
    {
      id: "gyms_active",
      label: "Academias ativas",
      value: String(gymsCount),
      status: statusFromThresholds(gymsCount, 3, 1),
      href: "/admin/gyms",
    },
    {
      id: "leads_qualified",
      label: "Leads qualificados (7d)",
      value: "—",
      delta: "Sem dados na janela",
      status: "neutral",
    },
  ];
}
