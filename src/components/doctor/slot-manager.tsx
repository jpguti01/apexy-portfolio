"use client";

import { useEffect, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type Slot = {
  id: string;
  date: string;
  time: string;
  duration_min: number;
  is_available: boolean;
};

type Appointment = {
  id: string;
  type: string;
  status: string;
  slot_id: string | null;
  patients: {
    profiles:
      | { name: string; phone: string | null }
      | { name: string; phone: string | null }[]
      | null;
  } | null;
};

interface Props {
  doctorId: string | null;
  slots: Slot[];
  apptBySlot: Record<string, Appointment>;
  todayStr: string;
  onScheduleSlot?: (slot: Slot) => void;
}

const statusColors: Record<string, string> = {
  pre_reservado: "text-yellow-400 bg-yellow-400/10",
  aguardando_pagamento: "text-orange-400 bg-orange-400/10",
  confirmed: "text-brand-primary bg-brand-primary-soft-10",
  cancelled: "text-danger bg-danger/10",
};

const statusLabel: Record<string, string> = {
  pre_reservado: "Pre-reservado",
  aguardando_pagamento: "Aguard. pagamento",
  confirmed: "Confirmado",
  cancelled: "Cancelado",
};

function groupByDate(slots: Slot[]) {
  const map = new Map<string, Slot[]>();
  for (const slot of slots) {
    if (!map.has(slot.date)) map.set(slot.date, []);
    map.get(slot.date)!.push(slot);
  }
  return map;
}

export function SlotManager({ doctorId, slots, apptBySlot, todayStr, onScheduleSlot }: Props) {
  const [localSlots, setLocalSlots] = useState<Slot[]>(slots);
  const [isPending, startTransition] = useTransition();
  const [newSlot, setNewSlot] = useState({ date: todayStr, time: "08:00", duration_min: "50" });
  const [showAdd, setShowAdd] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    setLocalSlots(slots);
  }, [slots]);

  async function addSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!doctorId) return;
    setSlotError(null);

    startTransition(async () => {
      const { data, error } = await supabase
        .from("available_slots")
        .insert({
          doctor_id: doctorId,
          date: newSlot.date,
          time: newSlot.time,
          duration_min: Number.parseInt(newSlot.duration_min, 10),
          is_available: true,
        })
        .select()
        .single();

      if (error || !data) {
        setSlotError("Nao foi possivel adicionar o horario. Tente novamente.");
        return;
      }

      setLocalSlots((prev) =>
        [...prev, data].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)),
      );
      setShowAdd(false);
    });
  }

  async function toggleAvailability(slot: Slot) {
    setSlotError(null);
    const nextAvailable = !slot.is_available;
    setLocalSlots((prev) =>
      prev.map((item) => (item.id === slot.id ? { ...item, is_available: nextAvailable } : item)),
    );

    startTransition(async () => {
      const { error } = await supabase
        .from("available_slots")
        .update({ is_available: nextAvailable })
        .eq("id", slot.id);

      if (error) {
        setLocalSlots((prev) =>
          prev.map((item) => (item.id === slot.id ? { ...item, is_available: !nextAvailable } : item)),
        );
        setSlotError("Nao foi possivel atualizar o horario.");
      }
    });
  }

  async function deleteSlot(slotId: string) {
    setSlotError(null);
    const previousSlots = localSlots;
    setLocalSlots((prev) => prev.filter((slot) => slot.id !== slotId));

    startTransition(async () => {
      const { error } = await supabase.from("available_slots").delete().eq("id", slotId);
      if (error) {
        setLocalSlots(previousSlots);
        setSlotError("Nao foi possivel remover o horario.");
      }
    });
  }

  const grouped = groupByDate(localSlots);
  const dates = Array.from(grouped.keys()).sort();

  return (
    <div className="space-y-6">
      {slotError && (
        <p className="rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
          {slotError}
        </p>
      )}

      {!showAdd ? (
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 rounded-card border border-brand-primary-soft-30 px-4 py-2.5 text-sm text-brand-primary transition-colors hover:bg-brand-primary-soft-10"
        >
          <Plus className="size-3.5" />
          Adicionar horario
        </button>
      ) : (
        <form
          onSubmit={addSlot}
          className="rounded-card border border-[var(--color-border)] bg-surface p-5"
        >
          <p className="mb-4 text-sm font-semibold text-text-primary">Novo horario disponivel</p>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <Field label="Data">
              <input
                type="date"
                required
                value={newSlot.date}
                min={todayStr}
                onChange={(event) => setNewSlot((slot) => ({ ...slot, date: event.target.value }))}
                className={inputCls}
              />
            </Field>
            <Field label="Horario">
              <input
                type="time"
                required
                value={newSlot.time}
                onChange={(event) => setNewSlot((slot) => ({ ...slot, time: event.target.value }))}
                className={inputCls}
              />
            </Field>
            <Field label="Duracao">
              <input
                type="number"
                min="15"
                max="120"
                step="5"
                value={newSlot.duration_min}
                onChange={(event) =>
                  setNewSlot((slot) => ({ ...slot, duration_min: event.target.value }))
                }
                className={inputCls}
              />
            </Field>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="flex-1 rounded-input border border-[var(--color-border)] py-2 text-xs text-text-muted"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 rounded-input bg-brand-primary py-2 text-xs font-medium text-on-primary disabled:opacity-60"
            >
              Adicionar
            </button>
          </div>
        </form>
      )}

      {dates.length === 0 ? (
        <div className="rounded-card border border-[var(--color-border)] bg-surface p-8 text-center">
          <p className="text-sm text-text-muted">Nenhum horario cadastrado nos proximos 14 dias.</p>
        </div>
      ) : (
        dates.map((date) => {
          const daySlots = grouped.get(date)!;
          const day = new Date(`${date}T12:00:00`);
          const isToday = date === todayStr;

          return (
            <div key={date}>
              <div className="mb-3 flex items-center gap-3">
                <p className="text-sm font-semibold text-text-primary">
                  {day.toLocaleDateString("pt-BR", {
                    weekday: "long",
                    day: "2-digit",
                    month: "long",
                  })}
                </p>
                {isToday && (
                  <span className="rounded-badge bg-brand-primary-soft-10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-brand-primary">
                    Hoje
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {daySlots.map((slot) => {
                  const appt = apptBySlot[slot.id];
                  const patientProfile = appt?.patients?.profiles;
                  const patientName = Array.isArray(patientProfile)
                    ? patientProfile[0]?.name
                    : patientProfile?.name;

                  return (
                    <div
                      key={slot.id}
                      className={`flex items-center gap-4 rounded-card border bg-surface p-4 ${
                        slot.is_available && !appt
                          ? "border-[var(--color-border)]"
                          : appt
                            ? "border-brand-primary-soft-20"
                            : "border-[var(--color-hairline)] opacity-50"
                      }`}
                    >
                      <div className="w-14 shrink-0 text-center">
                        <p className="text-sm font-bold text-text-primary">{slot.time.slice(0, 5)}</p>
                        <p className="text-[10px] text-text-muted">{slot.duration_min}min</p>
                      </div>

                      <div className="h-8 w-px shrink-0 bg-[var(--material-active)]" />

                      <div className="min-w-0 flex-1">
                        {appt ? (
                          <>
                            <p className="text-sm font-medium text-text-primary">
                              {patientName ?? "Paciente"}
                            </p>
                            <p className="mt-0.5 text-xs capitalize text-text-muted">
                              {appt.type.replace("_", " ")}
                            </p>
                          </>
                        ) : slot.is_available ? (
                          <p className="text-sm text-text-muted">Disponivel</p>
                        ) : (
                          <p className="text-sm text-text-muted line-through">Bloqueado</p>
                        )}
                      </div>

                      {appt && (
                        <span
                          className={`shrink-0 rounded-badge px-2 py-0.5 text-[10px] font-medium ${
                            statusColors[appt.status] ?? "bg-[var(--material-active)] text-text-muted"
                          }`}
                        >
                          {statusLabel[appt.status] ?? appt.status}
                        </span>
                      )}

                      {!appt && (
                        <div className="flex shrink-0 items-center gap-2">
                          {slot.is_available && (
                            <button
                              type="button"
                              onClick={() => onScheduleSlot?.(slot)}
                              disabled={isPending || !onScheduleSlot}
                              className="rounded border border-brand-primary-soft-30 px-2 py-1 text-[10px] font-medium text-brand-primary transition-colors hover:bg-brand-primary-soft-10 disabled:opacity-50"
                            >
                              Agendar
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleAvailability(slot)}
                            disabled={isPending}
                            className="rounded border border-[var(--color-border)] px-2 py-1 text-[10px] text-text-muted transition-colors hover:text-text-primary"
                          >
                            {slot.is_available ? "Bloquear" : "Liberar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSlot(slot.id)}
                            disabled={isPending}
                            className="rounded border border-[var(--color-border)] px-2 py-1 text-[10px] text-danger/60 transition-colors hover:text-danger"
                          >
                            Remover
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

const inputCls =
  "w-full rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-text-muted">{label}</span>
      {children}
    </label>
  );
}
