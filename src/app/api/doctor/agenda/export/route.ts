// GET /api/doctor/agenda/export
//
// Retorna .ics com os slots+appointments do doctor logado.
// Doctor pode importar no Google Calendar / Outlook / Apple Calendar
// via "Importar arquivo" ou subscribe URL.

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildICalendar, type ICalEvent } from "@/lib/ical/build";

export const runtime = "nodejs";

// Brazil timezone (sem DST desde 2019). Slots no DB sao date+time locais.
const BR_OFFSET_HOURS = -3;

function parseSlotToUtc(date: string, time: string): Date {
  // date YYYY-MM-DD, time HH:MM:SS or HH:MM
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  // Cria UTC: ano/mes/dia/h/m local, depois soma offset pra ir pra UTC
  return new Date(Date.UTC(y, mo - 1, d, h - BR_OFFSET_HOURS, mi));
}

export async function GET(): Promise<Response> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "doctor") {
    return NextResponse.json({ error: "doctor_only" }, { status: 403 });
  }

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!doctor) return NextResponse.json({ error: "no_doctor_record" }, { status: 404 });

  const today = new Date();
  const start = new Date(today); start.setDate(start.getDate() - 7);
  const end = new Date(today); end.setDate(end.getDate() + 90);
  const startStr = start.toISOString().split("T")[0];
  const endStr = end.toISOString().split("T")[0];

  const { data: slots } = await supabase
    .from("available_slots")
    .select("id, date, time, duration_min")
    .eq("doctor_id", doctor.id)
    .gte("date", startStr)
    .lte("date", endStr)
    .order("date")
    .order("time");

  const { data: appts } = await supabase
    .from("appointments")
    .select(`
      id, type, status, slot_id, notes,
      patients!appointments_patient_id_fkey (
        profiles!patients_profile_id_fkey ( name )
      )
    `)
    .eq("doctor_id", doctor.id)
    .neq("status", "cancelled");

  const apptBySlot: Record<string, { name: string | null; type: string | null; status: string; notes: string | null }> = {};
  for (const a of appts ?? []) {
    if (!a.slot_id) continue;
    const p = Array.isArray(a.patients) ? a.patients[0] : a.patients;
    const prof = p?.profiles;
    const profOne = Array.isArray(prof) ? prof[0] : prof;
    apptBySlot[a.slot_id] = {
      name: profOne?.name ?? null,
      type: a.type ?? null,
      status: a.status,
      notes: a.notes,
    };
  }

  const events: ICalEvent[] = (slots ?? []).map((s) => {
    const startUtc = parseSlotToUtc(s.date, s.time);
    const endUtc = new Date(startUtc.getTime() + (s.duration_min ?? 60) * 60 * 1000);
    const appt = apptBySlot[s.id];
    const summary = appt
      ? `Apexy · ${appt.name ?? "Paciente"}${appt.type ? ` (${appt.type})` : ""}`
      : "Apexy · Slot disponível";
    const description = appt
      ? [`Status: ${appt.status}`, appt.notes ? `Notas: ${appt.notes}` : null]
          .filter(Boolean).join("\n")
      : "Slot livre na agenda Apexy.";
    return {
      uid: `slot-${s.id}@apexy.app`,
      startUtc,
      endUtc,
      summary,
      description,
      location: "Apexy",
      status: appt ? (appt.status === "confirmed" ? "CONFIRMED" : "TENTATIVE") : "TENTATIVE",
    };
  });

  const ics = buildICalendar({
    calendarName: `Agenda Apexy — ${profile.name ?? "Profissional"}`,
    events,
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="agenda-apexy.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
