import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, BellRing, CalendarPlus, Clock, MessageCircle, Phone, Radar } from "lucide-react";
import { ApexyIconBadge } from "@/components/brand/apexy-icon-badge";

type TodayAppt = {
  id: string;
  status: string;
  type: string;
  notes: string | null;
  date: string;
  time: string;
  durationMin: number;
  patientName: string;
  patientPhone: string | null;
};

const STATUS_STYLE: Record<string, string> = {
  pre_reservado: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  aguardando_pagamento: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  confirmed: "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-20",
  cancelled: "bg-red-500/10 text-red-400 border-red-500/20",
};

export function DashboardTodayAgenda({ appointments, attentionCount = 0 }: { appointments: TodayAppt[]; attentionCount?: number }) {
  const t = useTranslations("doctor.dashboard.today_agenda");

  return (
    <section className="overflow-hidden rounded-card border border-[var(--color-border)] bg-surface">
      <header className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Clock size={14} className="text-text-muted" />
          <h2 className="text-sm font-semibold text-text-primary">{t("title")}</h2>
          <span className="text-[10px] uppercase tracking-widest text-text-muted">
            {t("count", { count: appointments.length })}
          </span>
        </div>
      </header>

      {appointments.length === 0 ? (
        <div className="px-5 py-5">
          <div className="relative isolate overflow-hidden rounded-card border border-[var(--color-hairline)] bg-[var(--material-card)] p-4">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 -z-10 opacity-80"
              style={{
                background:
                  "radial-gradient(circle at 15% 0%, rgb(var(--color-primary-rgb) / 0.1), transparent 34%), linear-gradient(135deg, rgba(255,255,255,0.04), transparent 42%)",
              }}
            />
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <ApexyIconBadge icon={Radar} tone="lime" size="md" active />
                <div>
                  <p className="text-sm font-semibold text-text-primary">{t("empty")}</p>
                  <p className="mt-1 max-w-xl text-xs leading-relaxed text-text-muted">
                    Janela livre para abrir horários, revisar pacientes sem check-in e deixar o próximo briefing pronto antes da demanda voltar.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-right sm:min-w-44">
                <div className="rounded-input theme-subpanel px-3 py-2">
                  <p className="font-syne text-base font-bold text-text-primary">{appointments.length}</p>
                  <p className="text-[9px] uppercase tracking-widest text-text-muted">consultas</p>
                </div>
                <div className="rounded-input border border-brand-primary-soft-20 bg-brand-primary-soft-10 px-3 py-2">
                  <p className="font-syne text-base font-bold text-brand-primary">{attentionCount}</p>
                  <p className="text-[9px] uppercase tracking-widest text-text-muted">alertas</p>
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Link
                href="/agenda"
                className="group inline-flex items-center justify-between rounded-input border border-brand-primary-soft-30 bg-brand-primary-soft-10 px-3 py-2 text-xs font-medium text-brand-primary transition-colors hover:bg-brand-primary-soft-15"
              >
                <span className="inline-flex items-center gap-2"><CalendarPlus size={13} />Liberar horários</span>
                <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="#alertas-clinicos"
                className="group inline-flex items-center justify-between rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2 text-xs font-medium text-text-primary transition-colors hover:bg-[var(--material-active)]"
              >
                <span className="inline-flex items-center gap-2"><BellRing size={13} />Revisar {attentionCount} alerta{attentionCount === 1 ? "" : "s"}</span>
                <ArrowRight size={12} className="text-text-muted transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--color-hairline)]">
          {appointments.map((appointment) => {
            const statusLabel = t.has(`statuses.${appointment.status}`) ? t(`statuses.${appointment.status}`) : appointment.status;
            const statusClass = STATUS_STYLE[appointment.status] ?? "bg-[var(--material-control)] text-text-muted border-[var(--color-border)]";
            const typeLabel = t.has(`types.${appointment.type}`) ? t(`types.${appointment.type}`) : appointment.type;

            return (
              <li key={appointment.id} className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-[var(--material-card)]">
                <div className="w-14 shrink-0 text-center">
                  <p className="font-syne text-base font-bold text-text-primary" style={{ letterSpacing: "-0.01em" }}>{appointment.time}</p>
                  <p className="text-[10px] text-text-muted">{appointment.durationMin} min</p>
                </div>
                <div className="h-10 w-px bg-[var(--material-active)]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-text-primary">{appointment.patientName}</p>
                  <p className="mt-0.5 text-xs text-text-muted">{typeLabel}</p>
                </div>
                {appointment.patientPhone && (
                  <a
                    href={`https://wa.me/${appointment.patientPhone.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-text-muted transition-colors hover:text-brand-primary"
                    title="WhatsApp"
                  >
                    <MessageCircle size={14} />
                  </a>
                )}
                {appointment.patientPhone && (
                  <a href={`tel:${appointment.patientPhone}`} className="text-text-muted transition-colors hover:text-text-primary" title="Ligar">
                    <Phone size={14} />
                  </a>
                )}
                <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusClass}`}>{statusLabel}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
