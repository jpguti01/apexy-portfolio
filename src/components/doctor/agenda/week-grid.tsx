"use client";

import { useEffect, useMemo, useState, type CSSProperties, type DragEvent } from "react";
import { AlertTriangle, Clock3, GripVertical, Sparkles, UserRound } from "lucide-react";
import { useLocale } from "next-intl";
import { cn } from "@/lib/utils";

export type AgendaSlot = { id: string; date: string; time: string; duration_min: number; is_available: boolean };
export type AgendaAppointment = {
  id: string;
  type: string;
  status: string;
  slot_id: string | null;
  notes?: string | null;
  patients:
    | {
        goal?: string | null;
        profiles: { name: string; phone: string | null } | { name: string; phone: string | null }[] | null;
      }
    | null;
};

interface Props {
  weekStart: Date;
  slots: AgendaSlot[];
  apptBySlot: Record<string, AgendaAppointment>;
  movingAppointmentId?: string | null;
  onSlotClick: (slot: AgendaSlot) => void;
  onEmptyCellClick: (date: string, hour: number) => void;
  onAppointmentDrop: (appointmentId: string, date: string, time: string) => void;
}

const HOUR_HEIGHT = 58;
const START_HOUR = 7;
const END_HOUR = 22;
const TOTAL_HOURS = END_HOUR - START_HOUR;

type WeekLocale = "pt-BR" | "en" | "es" | "fr" | "de" | "zh-CN";

const WEEK_COPY: Record<
  WeekLocale,
  {
    confirmed: string;
    awaiting: string;
    prebooked: string;
    blocked: string;
    available: string;
    create: string;
    now: string;
    hoverTitle: string;
    focus: string;
    alert: string;
    waitingRoom: string;
    firstVisit: string;
    returnVisit: string;
    reschedule: string;
    defaultGoal: string;
    diaryMissing: string;
    paymentPending: string;
    ready: string;
    calm: string;
    balanced: string;
    full: string;
    moveHint: string;
  }
> = {
  "pt-BR": {
    confirmed: "Confirmado",
    awaiting: "Aguarda pagto.",
    prebooked: "Pré-reservado",
    blocked: "Bloqueado",
    available: "Livre",
    create: "Criar horário",
    now: "Agora",
    hoverTitle: "Preview clínico",
    focus: "Foco",
    alert: "Alerta",
    waitingRoom: "Presença",
    firstVisit: "Primeira consulta",
    returnVisit: "Retorno",
    reschedule: "Reagendamento",
    defaultGoal: "Ajuste de plano, adesão e próximos passos.",
    diaryMissing: "Diário alimentar pendente.",
    paymentPending: "Aguardando confirmação de pagamento.",
    ready: "Pronto para sessão.",
    calm: "Tranquilo",
    balanced: "Equilibrado",
    full: "Cheio",
    moveHint: "Arraste para reagendar",
  },
  en: {
    confirmed: "Confirmed",
    awaiting: "Awaiting payment",
    prebooked: "Pre-booked",
    blocked: "Blocked",
    available: "Available",
    create: "Create time slot",
    now: "Now",
    hoverTitle: "Clinical preview",
    focus: "Focus",
    alert: "Alert",
    waitingRoom: "Presence",
    firstVisit: "First visit",
    returnVisit: "Follow-up",
    reschedule: "Reschedule",
    defaultGoal: "Plan adjustment, adherence, and next steps.",
    diaryMissing: "Food diary still missing.",
    paymentPending: "Waiting for payment confirmation.",
    ready: "Ready for session.",
    calm: "Calm",
    balanced: "Balanced",
    full: "Full",
    moveHint: "Drag to reschedule",
  },
  es: {
    confirmed: "Confirmado",
    awaiting: "Pendiente de pago",
    prebooked: "Pre-reservado",
    blocked: "Bloqueado",
    available: "Libre",
    create: "Crear horario",
    now: "Ahora",
    hoverTitle: "Vista clínica",
    focus: "Foco",
    alert: "Alerta",
    waitingRoom: "Presencia",
    firstVisit: "Primera consulta",
    returnVisit: "Retorno",
    reschedule: "Reprogramación",
    defaultGoal: "Ajuste del plan, adherencia y próximos pasos.",
    diaryMissing: "Diario alimentario pendiente.",
    paymentPending: "Esperando confirmación de pago.",
    ready: "Listo para la sesión.",
    calm: "Tranquilo",
    balanced: "Equilibrado",
    full: "Lleno",
    moveHint: "Arrastra para reprogramar",
  },
  fr: {
    confirmed: "Confirmé",
    awaiting: "Paiement attendu",
    prebooked: "Pré-réservé",
    blocked: "Bloqué",
    available: "Libre",
    create: "Créer un créneau",
    now: "Maintenant",
    hoverTitle: "Aperçu clinique",
    focus: "Focus",
    alert: "Alerte",
    waitingRoom: "Présence",
    firstVisit: "Première consultation",
    returnVisit: "Suivi",
    reschedule: "Replanification",
    defaultGoal: "Ajustement du plan, adhésion et prochaines étapes.",
    diaryMissing: "Journal alimentaire manquant.",
    paymentPending: "Confirmation de paiement attendue.",
    ready: "Prêt pour la séance.",
    calm: "Calme",
    balanced: "Équilibré",
    full: "Chargé",
    moveHint: "Glisser pour replanifier",
  },
  de: {
    confirmed: "Bestätigt",
    awaiting: "Zahlung offen",
    prebooked: "Vorreserviert",
    blocked: "Blockiert",
    available: "Frei",
    create: "Zeitfenster erstellen",
    now: "Jetzt",
    hoverTitle: "Klinische Vorschau",
    focus: "Fokus",
    alert: "Hinweis",
    waitingRoom: "Anwesenheit",
    firstVisit: "Ersttermin",
    returnVisit: "Rückkehr",
    reschedule: "Umbuchung",
    defaultGoal: "Plananpassung, Adhärenz und nächste Schritte.",
    diaryMissing: "Ernährungstagebuch offen.",
    paymentPending: "Wartet auf Zahlungsbestätigung.",
    ready: "Bereit für die Sitzung.",
    calm: "Ruhig",
    balanced: "Ausgeglichen",
    full: "Voll",
    moveHint: "Zum Umbuchen ziehen",
  },
  "zh-CN": {
    confirmed: "已确认",
    awaiting: "待付款",
    prebooked: "已预订",
    blocked: "已锁定",
    available: "空闲",
    create: "创建时间段",
    now: "现在",
    hoverTitle: "临床预览",
    focus: "重点",
    alert: "提醒",
    waitingRoom: "到场",
    firstVisit: "首次咨询",
    returnVisit: "复诊",
    reschedule: "改期",
    defaultGoal: "计划调整、依从性和下一步。",
    diaryMissing: "饮食日记待填写。",
    paymentPending: "等待付款确认。",
    ready: "已准备就绪。",
    calm: "轻松",
    balanced: "适中",
    full: "繁忙",
    moveHint: "拖动以改期",
  },
};

type SlotAppearance = {
  rgb: string;
  label: string;
  patientName?: string;
  goal?: string;
  alert: string;
  presence: string;
  kind: "available" | "blocked" | "confirmed" | "awaiting" | "prebooked" | "unknown";
};

function getProfile(appt?: AgendaAppointment) {
  return Array.isArray(appt?.patients?.profiles) ? appt?.patients?.profiles[0] : appt?.patients?.profiles;
}

function labelForType(type: string, copy: typeof WEEK_COPY[WeekLocale]) {
  if (type === "primeira_consulta") return copy.firstVisit;
  if (type === "retorno") return copy.returnVisit;
  if (type === "reagendamento") return copy.reschedule;
  return type.replaceAll("_", " ");
}

function appearanceFor(slot: AgendaSlot, copy: typeof WEEK_COPY[WeekLocale], appt?: AgendaAppointment): SlotAppearance {
  if (appt) {
    const patientName = getProfile(appt)?.name;
    const goal = appt.notes?.trim() || appt.patients?.goal || copy.defaultGoal;
    const map: Record<string, Pick<SlotAppearance, "rgb" | "label" | "kind" | "alert" | "presence">> = {
      confirmed: { rgb: "212 245 106", label: copy.confirmed, kind: "confirmed", alert: copy.diaryMissing, presence: copy.ready },
      aguardando_pagamento: { rgb: "245 135 74", label: copy.awaiting, kind: "awaiting", alert: copy.paymentPending, presence: copy.paymentPending },
      pre_reservado: { rgb: "245 190 80", label: copy.prebooked, kind: "prebooked", alert: copy.paymentPending, presence: copy.paymentPending },
    };
    const status = map[appt.status] ?? { rgb: "148 163 184", label: appt.status, kind: "unknown" as const, alert: copy.diaryMissing, presence: copy.ready };
    return { ...status, patientName, goal, label: status.label };
  }

  if (!slot.is_available) {
    return { rgb: "112 118 128", label: copy.blocked, kind: "blocked", alert: "", presence: "" };
  }

  return { rgb: "212 245 106", label: copy.available, kind: "available", alert: "", presence: "" };
}

function parseTime(t: string): { hour: number; minute: number } {
  const [h, m] = t.split(":");
  return { hour: Number(h), minute: Number(m) };
}

function topOffset(time: string): number {
  const { hour, minute } = parseTime(time);
  return (hour - START_HOUR) * HOUR_HEIGHT + (minute / 60) * HOUR_HEIGHT;
}

function heightFor(dur: number): number {
  return (dur / 60) * HOUR_HEIGHT;
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function formatIsoDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

function timeAtHour(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00:00`;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function AgendaWeekGrid({
  weekStart,
  slots,
  apptBySlot,
  movingAppointmentId,
  onSlotClick,
  onEmptyCellClick,
  onAppointmentDrop,
}: Props) {
  const localeRaw = useLocale();
  const locale: WeekLocale = localeRaw in WEEK_COPY ? localeRaw as WeekLocale : "pt-BR";
  const copy = WEEK_COPY[locale];
  const [now, setNow] = useState(() => new Date());
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const today = useMemo(() => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [now]);

  const days: Date[] = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    d.setHours(0, 0, 0, 0);
    return d;
  }), [weekStart]);

  const slotsByDay = useMemo(() => {
    const grouped: Record<string, AgendaSlot[]> = {};
    for (const slot of slots) {
      grouped[slot.date] ??= [];
      grouped[slot.date].push(slot);
    }
    return grouped;
  }, [slots]);

  const dayLoad = useMemo(() => {
    return days.map((d) => {
      const dateStr = formatIsoDate(d);
      const daySlots = slotsByDay[dateStr] ?? [];
      const appointments = daySlots.filter((slot) => apptBySlot[slot.id]).length;
      const capacity = Math.max(1, daySlots.filter((slot) => slot.is_available || apptBySlot[slot.id]).length);
      const pct = clamp(appointments / capacity, 0, 1);
      const label = pct >= 0.7 ? copy.full : pct >= 0.34 ? copy.balanced : copy.calm;
      const rgb = pct >= 0.7 ? "168 85 247" : pct >= 0.34 ? "245 190 80" : "212 245 106";
      return { pct, label, rgb };
    });
  }, [apptBySlot, copy, days, slotsByDay]);

  const hourLabels: number[] = Array.from({ length: TOTAL_HOURS + 1 }, (_, i) => START_HOUR + i);
  const currentDayIndex = days.findIndex((d) => isSameDay(d, today));
  const currentMinute = now.getHours() * 60 + now.getMinutes();
  const startMinute = START_HOUR * 60;
  const endMinute = END_HOUR * 60;
  const showNowLine = currentDayIndex >= 0 && currentMinute >= startMinute && currentMinute <= endMinute;
  const nowTop = ((currentMinute - startMinute) / 60) * HOUR_HEIGHT;
  const nowLabel = now.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

  function handleDragStart(event: DragEvent<HTMLButtonElement>, appointmentId: string) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", appointmentId);
  }

  function handleDragOver(event: DragEvent<HTMLElement>, targetKey: string) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropTarget(targetKey);
  }

  function handleDrop(event: DragEvent<HTMLElement>, date: string, time: string) {
    event.preventDefault();
    setDropTarget(null);
    const appointmentId = event.dataTransfer.getData("text/plain");
    if (appointmentId) onAppointmentDrop(appointmentId, date, time);
  }

  return (
    <div className="theme-panel overflow-visible rounded-card shadow-[0_30px_100px_-74px_rgb(var(--color-primary-rgb)/0.65)] backdrop-blur-xl">
      <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b theme-divider bg-[var(--material-control)]">
        <div />
        {days.map((d, idx) => {
          const isToday = isSameDay(d, today);
          const weekday = d.toLocaleDateString(locale, { weekday: "short" });
          const dayNum = d.getDate();
          const load = dayLoad[idx];
          return (
            <div
              key={d.toISOString()}
              className={cn(
                "relative border-l theme-hairline px-2 py-3 text-center transition-colors",
                isToday && "bg-brand-primary-soft-10",
              )}
              title={`${load.label}: ${Math.round(load.pct * 100)}%`}
            >
              <p className="text-[10px] uppercase tracking-wider text-text-muted">{weekday.replace(".", "")}</p>
              <p className={cn("mt-0.5 font-syne text-base font-semibold", isToday ? "text-brand-primary" : "text-text-primary")} style={{ letterSpacing: "0" }}>
                {dayNum}
              </p>
              <div className="theme-track mx-auto mt-2 h-1 w-11 overflow-hidden rounded-full">
                <span
                  className="block h-full rounded-full transition-all"
                  style={{ width: `${Math.max(10, load.pct * 100)}%`, background: `rgb(${load.rgb})`, boxShadow: `0 0 12px rgb(${load.rgb} / 0.45)` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="relative grid grid-cols-[56px_repeat(7,1fr)]" style={{ height: TOTAL_HOURS * HOUR_HEIGHT }}>
        {showNowLine && (
          <div
            aria-hidden
            className="pointer-events-none absolute left-[56px] right-0 z-30"
            style={{ top: nowTop }}
          >
            <div className="relative h-px bg-brand-primary shadow-[0_0_18px_rgb(var(--color-primary-rgb)/0.75)]">
              <span className="absolute -left-11 top-1/2 -translate-y-1/2 rounded-full border border-brand-primary-soft-30 bg-background px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-brand-primary">
                {copy.now} {nowLabel}
              </span>
              <span
                className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-brand-primary shadow-[0_0_18px_rgb(var(--color-primary-rgb)/0.9)]"
                style={{ left: `calc(${(currentDayIndex / 7) * 100}% + ${(1 / 14) * 100}%)` }}
              />
            </div>
          </div>
        )}

        <div className="theme-panel-muted relative border-r">
          {hourLabels.map((h, idx) => (
            <div
              key={h}
              className="absolute left-0 right-0 pr-2 text-right text-[10px] text-text-muted/75"
              style={{ top: idx * HOUR_HEIGHT, transform: "translateY(-50%)" }}
            >
              {idx === 0 ? null : `${h.toString().padStart(2, "0")}:00`}
            </div>
          ))}
        </div>

        {days.map((d, dayIdx) => {
          const dateStr = formatIsoDate(d);
          const daySlots = slotsByDay[dateStr] ?? [];
          return (
            <div key={dateStr} className="relative border-l theme-hairline">
              {hourLabels.map((_, idx) => (
                <div key={idx} className="pointer-events-none absolute left-0 right-0 border-t theme-hairline" style={{ top: idx * HOUR_HEIGHT }} />
              ))}

              {hourLabels.slice(0, -1).map((h, idx) => {
                const key = `${dateStr}-${h}`;
                const isTarget = dropTarget === key;
                return (
                  <button
                    key={key}
                    onClick={() => onEmptyCellClick(dateStr, h)}
                    onDragOver={(event) => handleDragOver(event, key)}
                    onDragLeave={() => setDropTarget(null)}
                    onDrop={(event) => handleDrop(event, dateStr, timeAtHour(h))}
                    aria-label={`${copy.create} ${dateStr} ${h}:00`}
                    className={cn(
                      "absolute left-0 right-0 cursor-pointer opacity-0 transition-all",
                      "hover:opacity-100 hover:bg-brand-primary-soft-10",
                      isTarget && "opacity-100 bg-brand-primary-soft-20 ring-1 ring-inset ring-brand-primary-soft-30",
                    )}
                    style={{ top: idx * HOUR_HEIGHT, height: HOUR_HEIGHT }}
                  />
                );
              })}

              {daySlots.map((slot) => {
                const appt = apptBySlot[slot.id];
                const appearance = appearanceFor(slot, copy, appt);
                const isAppointment = Boolean(appt);
                const canDropHere = !isAppointment && slot.is_available;
                const targetKey = `slot-${slot.id}`;
                const top = topOffset(slot.time);
                const height = Math.max(heightFor(slot.duration_min), 32);
                const typeLabel = appt ? labelForType(appt.type, copy) : appearance.label;
                const isMoving = appt?.id === movingAppointmentId;

                return (
                  <button
                    key={slot.id}
                    draggable={isAppointment}
                    onDragStart={isAppointment ? (event) => handleDragStart(event, appt!.id) : undefined}
                    onDragOver={canDropHere ? (event) => handleDragOver(event, targetKey) : undefined}
                    onDragLeave={canDropHere ? () => setDropTarget(null) : undefined}
                    onDrop={canDropHere ? (event) => handleDrop(event, slot.date, slot.time) : undefined}
                    onClick={() => onSlotClick(slot)}
                    className={cn(
                      "group/slot absolute left-1 right-1 z-10 overflow-visible rounded-[14px] px-2.5 py-2 text-left",
                      "theme-panel-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md",
                      "transition-all duration-300 hover:z-40 hover:-translate-y-0.5 hover:scale-[1.025] hover:border-[var(--color-border-mid)]",
                      "focus-visible:z-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary-soft-30",
                      canDropHere && dropTarget === targetKey && "scale-[1.02] border-brand-primary-soft-30 bg-brand-primary-soft-10",
                      isMoving && "opacity-45",
                      appearance.kind === "blocked" && "theme-panel-active text-text-muted/70",
                    )}
                    style={{
                      top,
                      height,
                      "--slot-rgb": appearance.rgb,
                      boxShadow:
                        `inset 2px 0 0 rgb(${appearance.rgb}), inset 0 1px 0 rgba(255,255,255,0.06), 0 14px 34px -30px rgb(${appearance.rgb} / 0.78)`,
                    } as CSSProperties}
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/slot:opacity-100"
                      style={{ background: `radial-gradient(circle at 18% 12%, rgb(${appearance.rgb} / 0.18), transparent 42%)` }}
                    />

                    <span className="relative z-10 flex items-start justify-between gap-2">
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 text-[10px] font-semibold leading-tight" style={{ color: `rgb(${appearance.rgb})` }}>
                          <span className="h-1.5 w-1.5 rounded-full shadow-[0_0_10px_currentColor]" style={{ background: `rgb(${appearance.rgb})` }} />
                          {slot.time.slice(0, 5)} · {appearance.label}
                        </span>
                        {appearance.patientName ? (
                          <span className="mt-1 block truncate text-[11px] font-semibold leading-tight text-text-primary">{appearance.patientName}</span>
                        ) : (
                          <span className="mt-1 block truncate text-[10px] font-medium leading-tight text-text-muted/75">{typeLabel}</span>
                        )}
                      </span>
                      {isAppointment && <GripVertical className="mt-0.5 size-3 shrink-0 text-text-muted/45" />}
                    </span>

                    {isAppointment && (
                      <div
                        className={cn(
                          "pointer-events-none absolute left-[calc(100%+10px)] top-1/2 z-50 w-72 -translate-y-1/2 rounded-[18px]",
                          "theme-popover p-3 text-left opacity-0",
                          "transition-all duration-200 group-hover/slot:translate-x-1 group-hover/slot:opacity-100",
                          dayIdx >= 5 && "left-auto right-[calc(100%+10px)] group-hover/slot:-translate-x-1",
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-primary">{copy.hoverTitle}</p>
                            <p className="mt-1 text-sm font-semibold text-text-primary">{appearance.patientName}</p>
                          </div>
                          <span
                            className="rounded-full border px-2 py-1 text-[10px] font-semibold"
                            style={{ borderColor: `rgb(${appearance.rgb} / 0.35)`, color: `rgb(${appearance.rgb})`, background: `rgb(${appearance.rgb} / 0.10)` }}
                          >
                            {appearance.label}
                          </span>
                        </div>

                        <div className="mt-3 space-y-2 text-xs">
                          <p className="flex gap-2 text-text-muted">
                            <UserRound className="mt-0.5 size-3.5 shrink-0 text-brand-primary" />
                            <span><strong className="text-text-primary">{copy.focus}:</strong> {typeLabel} — {appearance.goal}</span>
                          </p>
                          <p className="flex gap-2 text-text-muted">
                            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-[rgb(var(--color-orange-rgb))]" />
                            <span><strong className="text-text-primary">{copy.alert}:</strong> {appearance.alert}</span>
                          </p>
                          <p className="flex gap-2 text-text-muted">
                            <Clock3 className="mt-0.5 size-3.5 shrink-0 text-brand-primary" />
                            <span><strong className="text-text-primary">{copy.waitingRoom}:</strong> {appearance.presence}</span>
                          </p>
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-2 border-t theme-divider px-4 py-3 text-[10px] text-text-muted">
        {[
          { label: copy.available, rgb: "212 245 106" },
          { label: copy.prebooked, rgb: "245 190 80" },
          { label: copy.awaiting, rgb: "245 135 74" },
          { label: copy.confirmed, rgb: "212 245 106" },
          { label: copy.blocked, rgb: "112 118 128" },
        ].map((item) => (
          <span key={item.label} className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full shadow-[0_0_10px_currentColor]" style={{ background: `rgb(${item.rgb})`, color: `rgb(${item.rgb})` }} />
            {item.label}
          </span>
        ))}
        <span className="ml-auto hidden items-center gap-1.5 text-brand-primary md:flex">
          <Sparkles className="size-3" />
          {copy.moveHint}
        </span>
      </div>
    </div>
  );
}
