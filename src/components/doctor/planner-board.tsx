"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bell, Check, Phone, User, type LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Event = {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  event_type: string;
  priority: string;
  status: string;
  patient_id: string | null;
};

interface Props {
  doctorId: string;
  initialEvents: Event[];
}

const PRIORITIES = [
  { value: "low", color: "#64748B" },
  { value: "normal", color: "#9cc84a" },
  { value: "high", color: "#F59E0B" },
  { value: "urgent", color: "#EF4444" },
] as const;

const TYPES: Array<{ value: string; Icon: LucideIcon }> = [
  { value: "task", Icon: Check },
  { value: "consultation", Icon: User },
  { value: "followup", Icon: Phone },
  { value: "reminder", Icon: Bell },
] as const;

export function PlannerBoard({ doctorId, initialEvents }: Props) {
  const t = useTranslations("doctor.dashboard.planner");
  const locale = useLocale();
  const [events, setEvents] = useState(initialEvents);
  const [adding, setAdding] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    title: "",
    description: "",
    event_date: new Date().toISOString().split("T")[0],
    event_time: "",
    event_type: "task",
    priority: "normal",
  });

  async function createEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !doctorId) return;
    setActionError(null);
    const supabase = createClient();
    startTransition(async () => {
      const { data, error } = await supabase
        .from("planner_events")
        .insert({
          doctor_id: doctorId,
          title: form.title,
          description: form.description || null,
          event_date: form.event_date,
          event_time: form.event_time || null,
          event_type: form.event_type,
          priority: form.priority,
          status: "pending",
        })
        .select()
        .single();

      if (error || !data) {
        setActionError(t("errors.create"));
        return;
      }

      setEvents((prev) =>
        [...prev, data as Event].sort((a, b) =>
          (a.event_date + (a.event_time ?? "")).localeCompare(
            b.event_date + (b.event_time ?? "")
          )
        )
      );
      setForm({
        title: "",
        description: "",
        event_date: new Date().toISOString().split("T")[0],
        event_time: "",
        event_type: "task",
        priority: "normal",
      });
      setAdding(false);
    });
  }

  async function toggleComplete(ev: Event) {
    const supabase = createClient();
    const next = ev.status === "completed" ? "pending" : "completed";
    const prevStatus = ev.status;
    setActionError(null);
    setEvents((prev) =>
      prev.map((e) =>
        e.id === ev.id
          ? { ...e, status: next, }
          : e
      )
    );
    const { error } = await supabase
      .from("planner_events")
      .update({
        status: next,
        completed_at: next === "completed" ? new Date().toISOString() : null,
      })
      .eq("id", ev.id);

    if (error) {
      // Revert optimistic update
      setEvents((prev) =>
        prev.map((e) => (e.id === ev.id ? { ...e, status: prevStatus } : e))
      );
      setActionError(t("errors.update"));
    }
  }

  async function removeEvent(id: string) {
    const supabase = createClient();
    const prevEvents = events;
    setActionError(null);
    setEvents((prev) => prev.filter((e) => e.id !== id));
    const { error } = await supabase.from("planner_events").delete().eq("id", id);
    if (error) {
      // Restore on failure
      setEvents(prevEvents);
      setActionError(t("errors.remove"));
    }
  }

  const grouped = events.reduce<Record<string, Event[]>>((acc, ev) => {
    acc[ev.event_date] = acc[ev.event_date] ?? [];
    acc[ev.event_date].push(ev);
    return acc;
  }, {});

  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)]">
      {/* Add bar */}
      <div className="p-4 border-b border-[var(--color-border)]">
        {!adding ? (
          <button
            onClick={() => setAdding(true)}
            className="w-full text-sm text-brand-primary border border-brand-primary-soft-30 rounded-input py-2 hover:bg-brand-primary-soft-10 transition-colors"
          >
            {t("add_task")}
          </button>
        ) : (
          <form onSubmit={createEvent} className="space-y-2">
            <input
              autoFocus
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={t("title_placeholder")}
              className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-white/20"
            />
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder={t("description_placeholder")}
              rows={2}
              className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-white/20 resize-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={form.event_date}
                onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                className="bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-white/20"
              />
              <input
                type="time"
                value={form.event_time}
                onChange={(e) => setForm({ ...form, event_time: e.target.value })}
                className="bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-white/20"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.event_type}
                onChange={(e) => setForm({ ...form, event_type: e.target.value })}
                className="bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-white/20"
              >
                {TYPES.map((typeOption) => (
                  <option key={typeOption.value} value={typeOption.value}>
                    {t("types." + typeOption.value)}
                  </option>
                ))}
              </select>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-white/20"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {t("priorities." + p.value)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="flex-1 text-xs text-text-muted border border-[var(--color-border)] rounded-input py-2 hover:border-white/20"
              >
                {t("cancel")}
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="flex-1 text-xs font-medium bg-brand-primary text-on-primary rounded-input py-2 disabled:opacity-60"
              >
                {isPending ? t("saving") : t("save")}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* List */}
      <div className="p-4">
        {actionError && (
          <p className="mb-3 text-xs text-danger bg-danger/10 border border-danger/30 rounded-input px-3 py-2">
            {actionError}
          </p>
        )}
        {events.length === 0 ? (
          <p className="text-sm text-text-muted text-center py-8">
            {t("empty")}
          </p>
        ) : (
          <div className="space-y-5">
            {Object.entries(grouped).map(([date, items]) => {
              const d = new Date(date + "T12:00:00");
              return (
                <div key={date}>
                  <p className="text-[10px] uppercase tracking-widest text-text-muted mb-2">
                    {d.toLocaleDateString(locale, {
                      weekday: "long",
                      day: "2-digit",
                      month: "short",
                    })}
                  </p>
                  <div className="space-y-2">
                    {items.map((ev) => {
                      const priority =
                        PRIORITIES.find((p) => p.value === ev.priority) ?? PRIORITIES[1];
                      const type =
                        TYPES.find((t) => t.value === ev.event_type) ?? TYPES[0];
                      const typeLabel = t("types." + type.value);
                      const done = ev.status === "completed";
                      return (
                        <div
                          key={ev.id}
                          className={`flex items-start gap-3 p-3 rounded-input border ${
                            done
                              ? "border-white/[0.03] bg-[var(--material-card)] opacity-60"
                              : "border-[var(--color-border)] bg-background"
                          }`}
                        >
                          <button
                            onClick={() => toggleComplete(ev)}
                            className="w-5 h-5 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-colors"
                            style={{
                              borderColor: done ? "var(--color-primary)" : priority.color,
                              background: done ? "var(--color-primary)" : "transparent",
                            }}
                          >
                            {done && (
                              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <type.Icon className="size-3.5 text-brand-primary" aria-label={typeLabel} />
                              <p
                                className={`text-sm font-medium ${
                                  done
                                    ? "text-text-muted line-through"
                                    : "text-text-primary"
                                }`}
                              >
                                {ev.title}
                              </p>
                              {ev.event_time && (
                                <span className="text-[10px] text-text-muted">
                                  {ev.event_time.slice(0, 5)}
                                </span>
                              )}
                            </div>
                            {ev.description && (
                              <p className="text-xs text-text-muted mt-1">
                                {ev.description}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => removeEvent(ev.id)}
                            className="text-text-muted hover:text-danger text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                            title={t("remove")}
                            aria-label={t("remove")}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                            </svg>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
