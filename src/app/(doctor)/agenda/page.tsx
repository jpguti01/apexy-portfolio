import { getLocale } from "next-intl/server";
import { HelpContextButton } from "@/components/academy/help-context-button";
import { AgendaView } from "@/components/doctor/agenda/agenda-view";
import { CalendarDown } from "@/components/doctor/agenda/calendar-export-button";
import { NewAppointmentButton } from "@/components/doctor/agenda/new-appointment-button";
import { PageHeader } from "@/components/doctor/page-header";
import { requirePortal } from "@/lib/auth/require";
import { createClient } from "@/lib/supabase/server";

const AGENDA_PAGE_COPY: Record<string, { title: string; week: string; confirmed: [string, string]; pending: [string, string] }> = {
  "pt-BR": { title: "Agenda", week: "Semana de", confirmed: ["confirmada", "confirmadas"], pending: ["pendente", "pendentes"] },
  en: { title: "Schedule", week: "Week of", confirmed: ["confirmed", "confirmed"], pending: ["pending", "pending"] },
  es: { title: "Agenda", week: "Semana del", confirmed: ["confirmada", "confirmadas"], pending: ["pendiente", "pendientes"] },
  fr: { title: "Agenda", week: "Semaine du", confirmed: ["confirmée", "confirmées"], pending: ["en attente", "en attente"] },
  de: { title: "Kalender", week: "Woche vom", confirmed: ["bestätigt", "bestätigt"], pending: ["ausstehend", "ausstehend"] },
  "zh-CN": { title: "日程", week: "周", confirmed: ["已确认", "已确认"], pending: ["待处理", "待处理"] },
};

export default async function AgendaPage() {
  const locale = await getLocale();
  const copy = AGENDA_PAGE_COPY[locale] ?? AGENDA_PAGE_COPY["pt-BR"];
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();

  const { data: doctor } = await supabase.from("doctors").select("id").eq("profile_id", profile.id).single();
  const doctorId = doctor?.id ?? null;

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", profile.id)
    .eq("type", "appointment_reminder")
    .is("read_at", null);

  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - 7);
  const end = new Date(today);
  end.setDate(end.getDate() + 42);
  const todayStr = today.toISOString().split("T")[0];
  const startStr = start.toISOString().split("T")[0];
  const endStr = end.toISOString().split("T")[0];

  const [slotsResult, appointmentsResult, patientsResult] = await Promise.all([
    doctorId
      ? supabase.from("available_slots").select("*").eq("doctor_id", doctorId).gte("date", startStr).lte("date", endStr).order("date").order("time")
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("appointments")
          .select(`id, type, status, slot_id, notes, patients!appointments_patient_id_fkey (id, goal, profiles!patients_profile_id_fkey (name, phone))`)
          .eq("doctor_id", doctorId).neq("status", "cancelled")
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase.from("patients").select(`id, profiles!patients_profile_id_fkey (name)`).eq("assigned_doctor_id", doctorId).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  const slots = slotsResult.data ?? [];
  const appointments = appointmentsResult.data ?? [];
  const patients = (patientsResult.data ?? []).map((p) => {
    const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
    return { id: p.id, name: prof?.name ?? "-" };
  });

  const apptBySlot: Record<string, (typeof appointments)[number]> = {};
  for (const appointment of appointments) {
    if (appointment.slot_id) apptBySlot[appointment.slot_id] = appointment;
  }

  const weekStart = new Date(today);
  const day = weekStart.getDay();
  const diff = weekStart.getDate() - day + (day === 0 ? -6 : 1);
  weekStart.setDate(diff);
  const weekStartStr = weekStart.toISOString().split("T")[0];
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekEndStr = weekEnd.toISOString().split("T")[0];

  const slotsThisWeek = slots.filter((slot) => slot.date >= weekStartStr && slot.date <= weekEndStr);
  const confirmedCount = slotsThisWeek.filter((slot) => apptBySlot[slot.id]?.status === "confirmed").length;
  const pendingCount = slotsThisWeek.filter((slot) => {
    const appointment = apptBySlot[slot.id];
    return appointment && (appointment.status === "pre_reservado" || appointment.status === "aguardando_pagamento");
  }).length;

  const fmt = (d: Date) => d.toLocaleDateString(locale, { day: "2-digit", month: "short" }).replace(".", "");
  const subtitleParts = [
    locale === "zh-CN" ? `${fmt(weekStart)} - ${fmt(weekEnd)}` : `${copy.week} ${fmt(weekStart)} - ${fmt(weekEnd)}`,
    `${confirmedCount} ${copy.confirmed[confirmedCount === 1 ? 0 : 1]}`,
    `${pendingCount} ${copy.pending[pendingCount === 1 ? 0 : 1]}`,
  ];

  return (
    <div data-design="2.0" className="mx-auto max-w-6xl">
      <PageHeader
        title={copy.title}
        subtitle={subtitleParts.join(" · ")}
        titleAccessory={<HelpContextButton menu="agenda" />}
        actions={
          <div className="flex items-center gap-2">
            <CalendarDown />
            <NewAppointmentButton doctorId={doctorId} patients={patients} todayStr={todayStr} />
          </div>
        }
      />
      <AgendaView doctorId={doctorId} slots={slots} apptBySlot={apptBySlot} patients={patients} todayStr={todayStr} />
    </div>
  );
}
