// src/app/(admin)/saude/data/fetch-timeline.ts
import { createClient } from "@/lib/supabase/server";
import type { TimelineEvent } from "./types";

const MAX_EVENTS = 20;

function relativeTime(iso: string, now: Date): string {
  const past = new Date(iso);
  const diffMs = now.getTime() - past.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "agora";
  if (mins < 60) return `${mins}min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

export async function fetchTimeline(): Promise<TimelineEvent[]> {
  const supabase = await createClient();
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 24 * 3600_000).toISOString();

  const events: TimelineEvent[] = [];

  const [checkins, paidPayments, gymClaims, newGyms] = await Promise.all([
    supabase
      .from("daily_checkins")
      .select("id, created_at, patient_id, patients!inner(profile_id, profiles!inner(name))")
      .gte("created_at", dayAgo)
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("payments")
      .select("id, paid_at, amount")
      .eq("status", "paid")
      .gte("paid_at", dayAgo)
      .order("paid_at", { ascending: false })
      .limit(10),
    supabase
      .from("gym_owner_invites")
      .select("id, claimed_at, owner_name, gym_id, gyms!inner(name)")
      .gte("claimed_at", dayAgo)
      .not("claimed_at", "is", null)
      .order("claimed_at", { ascending: false })
      .limit(5),
    supabase
      .from("gyms")
      .select("id, name, created_at")
      .gte("created_at", dayAgo)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  type CheckinRow = {
    id: string;
    created_at: string;
    patients: { profiles: { name: string } | Array<{ name: string }> };
  };
  for (const c of (checkins.data ?? []) as unknown as CheckinRow[]) {
    const prof = Array.isArray(c.patients.profiles) ? c.patients.profiles[0] : c.patients.profiles;
    events.push({
      id: `checkin:${c.id}`,
      at: c.created_at,
      kind: "checkin",
      text: `${prof?.name ?? "Paciente"} fez check-in`,
    });
  }

  for (const p of paidPayments.data ?? []) {
    const amt = p.amount ? `R$ ${(p.amount).toFixed(2).replace(".", ",")}` : "R$ —";
    events.push({
      id: `paid:${p.id}`,
      at: p.paid_at ?? "",
      kind: "payment",
      text: `Pagamento confirmado · ${amt}`,
    });
  }

  type ClaimRow = { id: string; claimed_at: string; owner_name: string; gyms: { name: string } | Array<{ name: string }> };
  for (const g of (gymClaims.data ?? []) as unknown as ClaimRow[]) {
    const gymName = Array.isArray(g.gyms) ? g.gyms[0]?.name : g.gyms?.name;
    events.push({
      id: `gymclaim:${g.id}`,
      at: g.claimed_at,
      kind: "gym",
      text: `${g.owner_name} ativou ${gymName}`,
    });
  }

  for (const g of newGyms.data ?? []) {
    events.push({
      id: `newgym:${g.id}`,
      at: g.created_at,
      kind: "new_gym",
      text: `Academia ${g.name} criada`,
    });
  }

  events.sort((a, b) => b.at.localeCompare(a.at));

  return events.slice(0, MAX_EVENTS).map((e) => ({
    ...e,
    text: `${relativeTime(e.at, now)} · ${e.text}`,
  }));
}
