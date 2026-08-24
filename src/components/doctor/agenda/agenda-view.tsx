"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck2, CalendarClock, CalendarDays, ChevronLeft, ChevronRight, LayoutList, MessageSquareText, Repeat, Sparkles, WandSparkles } from "lucide-react";
import { useLocale } from "next-intl";
import { AgendaWeekGrid, type AgendaAppointment, type AgendaSlot } from "./week-grid";
import {
  AppointmentCreateDialog,
  type AppointmentCreateDraft,
  type AppointmentCreateResult,
} from "./appointment-create-dialog";
import { RecurrenceModal } from "./recurrence-modal";
import { SlotManager } from "../slot-manager";

interface Patient { id: string; name: string }

interface Props {
  doctorId: string | null;
  slots: AgendaSlot[];
  apptBySlot: Record<string, AgendaAppointment>;
  patients: Patient[];
  todayStr: string;
}

type View = "week" | "list";

const VIEW_COPY: Record<string, {
  today: string;
  previousWeek: string;
  nextWeek: string;
  week: string;
  list: string;
  recurrence: string;
  focusTitle: string;
  focusKicker: string;
  noNext: string;
  noNextBody: string;
  apexSummary: string;
  checklist: string;
  optimize: string;
  smartGapTitle: string;
  smartGapBody: string;
  moveSuccess: string;
  moveError: string;
  optimizing: string;
  created: (count: number) => string;
}> = {
  "pt-BR": {
    today: "Hoje",
    previousWeek: "Semana anterior",
    nextWeek: "Próxima semana",
    week: "Semana",
    list: "Lista",
    recurrence: "Recorrência",
    focusTitle: "Sala de Espera Digital",
    focusKicker: "Foco do momento",
    noNext: "Sem próxima consulta no radar",
    noNextBody: "Dia bom para liberar horários, revisar alertas e preparar briefings.",
    apexSummary: "Apex preparou os pontos essenciais para a sessão.",
    checklist: "Checar adesão, pendências e próximo passo antes de chamar.",
    optimize: "Otimizar brechas",
    smartGapTitle: "Smart Gaps",
    smartGapBody: "A IA busca janelas ociosas e sugere encaixes com pacientes que precisam de retorno.",
    moveSuccess: "Consulta reagendada com sucesso.",
    moveError: "Não consegui reagendar. Verifique se o horário ainda está livre.",
    optimizing: "Sugestão de brecha preparada. Revise a lista de retornos antes de enviar convites.",
    created: (count) => `${count} horário${count === 1 ? "" : "s"} criado${count === 1 ? "" : "s"} com sucesso.`,
  },
  en: {
    today: "Today",
    previousWeek: "Previous week",
    nextWeek: "Next week",
    week: "Week",
    list: "List",
    recurrence: "Recurrence",
    focusTitle: "Digital Waiting Room",
    focusKicker: "Current focus",
    noNext: "No upcoming appointment in sight",
    noNextBody: "Good moment to open slots, review alerts, and prepare briefings.",
    apexSummary: "Apex prepared the essential session points.",
    checklist: "Check adherence, open items, and the next action before calling.",
    optimize: "Optimize gaps",
    smartGapTitle: "Smart Gaps",
    smartGapBody: "AI scans idle windows and suggests fit-ins for patients who need a follow-up.",
    moveSuccess: "Appointment rescheduled.",
    moveError: "Could not reschedule. Make sure the time is still available.",
    optimizing: "Gap suggestion prepared. Review follow-ups before sending invites.",
    created: (count) => `${count} time slot${count === 1 ? "" : "s"} created successfully.`,
  },
};

function startOfWeek(d: Date): Date {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  const dow = copy.getDay();
  const diff = (dow + 6) % 7;
  copy.setDate(copy.getDate() - diff);
  return copy;
}

function formatWeekRange(start: Date, locale: string): string {
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const sMonth = start.toLocaleDateString(locale, { month: "short" }).replace(".", "");
  const eMonth = end.toLocaleDateString(locale, { month: "short" }).replace(".", "");
  if (start.getMonth() === end.getMonth()) return `${start.getDate()} - ${end.getDate()} ${sMonth} ${start.getFullYear()}`;
  return `${start.getDate()} ${sMonth} - ${end.getDate()} ${eMonth} ${start.getFullYear()}`;
}

function appointmentDate(slot: AgendaSlot) {
  return new Date(`${slot.date}T${slot.time.length === 5 ? `${slot.time}:00` : slot.time}`);
}

function getPatientName(appt: AgendaAppointment | undefined) {
  const profile = Array.isArray(appt?.patients?.profiles) ? appt?.patients?.profiles[0] : appt?.patients?.profiles;
  return profile?.name ?? "Paciente";
}

function formatVisitType(type: string, locale: string) {
  const pt = locale === "pt-BR";
  if (type === "primeira_consulta") return pt ? "Primeira consulta" : "First visit";
  if (type === "retorno") return pt ? "Retorno" : "Follow-up";
  if (type === "reagendamento") return pt ? "Reagendamento" : "Reschedule";
  return type.replaceAll("_", " ");
}

function findSmartGap(
  slots: AgendaSlot[],
  apptBySlot: Record<string, AgendaAppointment>,
  locale: string,
) {
  const byDate = new Map<string, AgendaSlot[]>();
  for (const slot of slots) {
    if (!apptBySlot[slot.id]) continue;
    byDate.set(slot.date, [...(byDate.get(slot.date) ?? []), slot]);
  }

  for (const [, booked] of byDate) {
    const sorted = booked.sort((a, b) => a.time.localeCompare(b.time));
    for (let i = 0; i < sorted.length - 1; i += 1) {
      const currentEnd = appointmentDate(sorted[i]).getTime() + sorted[i].duration_min * 60_000;
      const nextStart = appointmentDate(sorted[i + 1]).getTime();
      const gapMin = Math.round((nextStart - currentEnd) / 60_000);
      if (gapMin >= 60) {
        return {
          minutes: gapMin,
          date: sorted[i].date,
          time: new Date(currentEnd).toLocaleTimeString(locale, {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };
      }
    }
  }

  return null;
}

export function AgendaView({ doctorId, slots, apptBySlot, patients, todayStr }: Props) {
  const locale = useLocale();
  const copy = VIEW_COPY[locale] ?? VIEW_COPY["pt-BR"];
  const router = useRouter();
  const [view, setView] = useState<View>("week");
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const [recurrenceOpen, setRecurrenceOpen] = useState(false);
  const [bookingDraft, setBookingDraft] = useState<AppointmentCreateDraft | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [movingAppointmentId, setMovingAppointmentId] = useState<string | null>(null);

  const weekRangeLabel = useMemo(() => formatWeekRange(weekStart, locale), [weekStart, locale]);

  const nextAppointment = useMemo(() => {
    const now = new Date();
    return slots
      .map((slot) => ({ slot, appt: apptBySlot[slot.id], at: appointmentDate(slot) }))
      .filter((item) => item.appt && item.at >= now)
      .sort((a, b) => a.at.getTime() - b.at.getTime())[0] ?? null;
  }, [apptBySlot, slots]);

  const smartGap = findSmartGap(slots, apptBySlot, locale);

  function shiftWeek(delta: number) {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + delta * 7);
    setWeekStart(d);
  }

  function goToToday() {
    setWeekStart(startOfWeek(new Date()));
  }

  function openBookingDraft(draft: AppointmentCreateDraft) {
    setFeedback(null);
    setBookingDraft(draft);
  }

  function handleSlotClick(slot: AgendaSlot) {
    if (apptBySlot[slot.id] || !slot.is_available) {
      setView("list");
      return;
    }

    openBookingDraft({
      slotId: slot.id,
      date: slot.date,
      time: slot.time.slice(0, 5),
      durationMin: slot.duration_min,
    });
  }

  function handleEmptyCellClick(date: string, hour: number) {
    openBookingDraft({
      date,
      time: `${hour.toString().padStart(2, "0")}:00`,
      durationMin: 50,
    });
  }

  function handleRecurrenceCreated(count: number) {
    setFeedback(copy.created(count));
    setTimeout(() => {
      router.refresh();
      setFeedback(null);
    }, 1500);
  }

  async function handleAppointmentDrop(appointmentId: string, date: string, time: string) {
    if (!doctorId || movingAppointmentId) return;
    setMovingAppointmentId(appointmentId);
    setFeedback(null);

    try {
      const response = await fetch("/api/agenda/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointment_id: appointmentId, date, time }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.ok === false) throw new Error(payload?.error ?? "reschedule_failed");
      setFeedback(copy.moveSuccess);
      router.refresh();
    } catch {
      setFeedback(copy.moveError);
    } finally {
      setMovingAppointmentId(null);
      window.setTimeout(() => setFeedback(null), 2600);
    }
  }

  function handleOptimizeGaps() {
    setFeedback(copy.optimizing);
    window.setTimeout(() => setFeedback(null), 3200);
  }

  function handleAppointmentCreated(result: AppointmentCreateResult) {
    const chargedLabel = result.paymentMethod === "card" ? "Link do cartao" : "Link PIX";
    setFeedback(
      result.charged
        ? `Consulta criada. ${chargedLabel}: ${result.paymentLink ?? "gerado"}`
        : "Consulta criada e confirmada.",
    );
    window.setTimeout(() => setFeedback(null), 3200);
  }

  const nextPatientName = nextAppointment ? getPatientName(nextAppointment.appt) : null;
  const nextTime = nextAppointment?.slot.time.slice(0, 5);
  const nextType = nextAppointment?.appt ? formatVisitType(nextAppointment.appt.type, locale) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2">
          <button onClick={() => shiftWeek(-1)} className="flex h-8 w-8 items-center justify-center rounded-input border border-[var(--color-border)] bg-surface text-text-muted transition-colors hover:border-[var(--color-border-mid)] hover:text-text-primary" aria-label={copy.previousWeek}>
            <ChevronLeft size={14} />
          </button>
          <button onClick={goToToday} className="rounded-input border border-[var(--color-border)] bg-surface px-3 py-1.5 text-xs font-medium text-text-muted transition-colors hover:text-text-primary">
            {copy.today}
          </button>
          <button onClick={() => shiftWeek(1)} className="flex h-8 w-8 items-center justify-center rounded-input border border-[var(--color-border)] bg-surface text-text-muted transition-colors hover:border-[var(--color-border-mid)] hover:text-text-primary" aria-label={copy.nextWeek}>
            <ChevronRight size={14} />
          </button>
          <span className="ml-2 text-sm font-medium capitalize text-text-primary">{weekRangeLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-input border border-[var(--color-border)] bg-surface p-0.5">
            <button onClick={() => setView("week")} className={`flex items-center gap-1.5 rounded-[calc(var(--radius-input)-2px)] px-3 py-1.5 text-xs font-medium transition-all ${view === "week" ? "bg-brand-primary text-on-primary" : "text-text-muted hover:text-text-primary"}`}>
              <CalendarDays size={12} />{copy.week}
            </button>
            <button onClick={() => setView("list")} className={`flex items-center gap-1.5 rounded-[calc(var(--radius-input)-2px)] px-3 py-1.5 text-xs font-medium transition-all ${view === "list" ? "bg-brand-primary text-on-primary" : "text-text-muted hover:text-text-primary"}`}>
              <LayoutList size={12} />{copy.list}
            </button>
          </div>

          <button onClick={() => setRecurrenceOpen(true)} className="inline-flex items-center gap-1.5 rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2 text-xs font-medium text-text-primary transition-colors hover:bg-[var(--material-active)]">
            <Repeat size={12} />{copy.recurrence}
          </button>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.25fr_0.75fr]">
        <section className="relative overflow-hidden rounded-card border border-brand-primary-soft-20 bg-brand-primary-soft-10 p-4 shadow-[0_28px_90px_-70px_rgb(var(--color-primary-rgb)/0.75)] backdrop-blur-xl">
          <span aria-hidden className="absolute -right-14 -top-20 h-44 w-44 rounded-full bg-brand-primary-soft-20 blur-3xl" />
          <div className="relative flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-primary">
                <Sparkles className="size-3" />{copy.focusKicker}
              </p>
              <h2 className="mt-1 font-syne text-xl font-bold text-text-primary">{copy.focusTitle}</h2>
              {nextAppointment ? (
                <p className="mt-1 text-sm text-text-muted">
                  {nextTime} · <strong className="text-text-primary">{nextPatientName}</strong> · {nextType}
                </p>
              ) : (
                <p className="mt-1 text-sm text-text-muted">{copy.noNext}</p>
              )}
            </div>
            <div className="theme-panel-muted rounded-[18px] px-3 py-2 text-xs text-text-muted">
              <p className="flex items-center gap-2 text-text-primary"><CalendarCheck2 className="size-3.5 text-brand-primary" />{nextAppointment ? copy.apexSummary : copy.noNextBody}</p>
              {nextAppointment && <p className="mt-1.5">{copy.checklist}</p>}
            </div>
          </div>
        </section>

        <section className="theme-panel rounded-card p-4 backdrop-blur-xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-primary">
                <WandSparkles className="size-3" />{copy.smartGapTitle}
              </p>
              <p className="mt-1 text-sm text-text-primary">
                {smartGap ? `${smartGap.minutes} min livres às ${smartGap.time}` : copy.smartGapBody}
              </p>
            </div>
            <CalendarClock className="size-5 text-brand-primary" />
          </div>
          <button onClick={handleOptimizeGaps} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-input bg-brand-primary px-3 py-2 text-xs font-semibold text-on-primary transition-transform hover:-translate-y-0.5">
            <MessageSquareText className="size-3.5" />{copy.optimize}
          </button>
        </section>
      </div>

      {feedback && <div className="rounded-input border border-brand-primary-soft-30 bg-brand-primary-soft-10 px-3 py-2 text-xs text-brand-primary">{feedback}</div>}

      {view === "week" ? (
        <AgendaWeekGrid
          weekStart={weekStart}
          slots={slots}
          apptBySlot={apptBySlot}
          movingAppointmentId={movingAppointmentId}
          onSlotClick={handleSlotClick}
          onEmptyCellClick={handleEmptyCellClick}
          onAppointmentDrop={handleAppointmentDrop}
        />
      ) : (
        <SlotManager
          doctorId={doctorId}
          slots={slots}
          apptBySlot={apptBySlot}
          todayStr={todayStr}
          onScheduleSlot={(slot) =>
            openBookingDraft({
              slotId: slot.id,
              date: slot.date,
              time: slot.time.slice(0, 5),
              durationMin: slot.duration_min,
            })
          }
        />
      )}

      <RecurrenceModal open={recurrenceOpen} onClose={() => setRecurrenceOpen(false)} doctorId={doctorId} onCreated={handleRecurrenceCreated} />
      <AppointmentCreateDialog
        open={bookingDraft !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setBookingDraft(null);
        }}
        doctorId={doctorId}
        patients={patients}
        todayStr={todayStr}
        initialDraft={bookingDraft}
        onCreated={handleAppointmentCreated}
      />
    </div>
  );
}
