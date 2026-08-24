"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  FileClock,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

type StalePatient = { id: string; name: string; phone?: string | null; lastCheckin?: string | null };
type PlanExpiring = { id: string; title: string; validUntil: string; patientName: string };

interface Props {
  stalePatients: StalePatient[];
  plansExpiring: PlanExpiring[];
}

function daysSince(date: string | null | undefined): number | null {
  if (!date) return null;
  return Math.floor((Date.now() - new Date(date + "T00:00:00").getTime()) / (1000 * 60 * 60 * 24));
}
function daysUntil(date: string): number {
  return Math.ceil((new Date(date + "T00:00:00").getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

function priorityFor(days: number | null) {
  if (days === null || days >= 30) {
    return {
      label: "Alta",
      className: "border-red-500/25 bg-red-500/10 text-red-300",
    };
  }
  if (days >= 14) {
    return {
      label: "Atenção",
      className: "border-[rgb(245_135_74/0.32)] bg-[rgb(245_135_74/0.10)] text-[rgb(245_135_74)]",
    };
  }
  return {
    label: "Revisar",
    className: "border-brand-primary-soft-30 bg-brand-primary-soft-10 text-brand-primary",
  };
}

function whatsappHref(phone: string | null | undefined): string | null {
  const digits = phone?.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : null;
}

function whatsappHrefWithText(phone: string | null | undefined, message: string): string | null {
  const digits = phone?.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
}

function buildReactivationMessage(patient: StalePatient): string {
  const days = daysSince(patient.lastCheckin);
  const firstName = patient.name.trim().split(/\s+/)[0] || patient.name;
  const absenceText = days === null
    ? "faz tempo que nao vejo seu check-in por aqui"
    : `vi que voce esta ha ${days} dias sem check-in`;

  return [
    `Oi, ${firstName}. Tudo bem?`,
    `${absenceText} e queria te chamar para retomarmos com calma.`,
    "Nao precisa voltar perfeito: me manda um check-in rapido hoje e eu reviso o proximo passo pra voce.",
    "Se preferir, tambem posso abrir um horario de retorno pra ajustarmos o plano sem pressa.",
  ].join(" ");
}

export function DashboardAlerts({ stalePatients, plansExpiring }: Props) {
  const t = useTranslations("doctor.dashboard.alerts");
  const [batchOpen, setBatchOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [approved, setApproved] = useState(false);
  const hasAlerts = stalePatients.length > 0 || plansExpiring.length > 0;
  const reactivationQueue = useMemo(
    () => stalePatients.map((patient) => ({
      ...patient,
      days: daysSince(patient.lastCheckin),
      message: buildReactivationMessage(patient),
    })),
    [stalePatients],
  );

  return (
    <section id="alertas-clinicos" className="bg-surface rounded-card border border-[var(--color-border)] overflow-hidden">
      <header className="px-5 py-3.5 flex items-center gap-2 border-b border-[var(--color-border)]">
        <AlertTriangle size={14} className="text-[#F59E0B]" />
        <h2 className="text-sm font-semibold text-text-primary">{t("title")}</h2>
        {hasAlerts && (
          <span className="ml-auto text-[10px] text-text-muted uppercase tracking-widest">
            {t("item_count", { count: stalePatients.length + plansExpiring.length })}
          </span>
        )}
      </header>

      {!hasAlerts ? (
        <div className="px-5 py-5">
          <EmptyState
            compact
            icon={ShieldCheck}
            eyebrow="Radar clínico"
            title={t("empty")}
            description="Sem pacientes parados ou planos vencendo agora. Use este espaço para preparar próximas mensagens e revisar a semana."
            action={{ label: "Abrir pacientes", href: "/pacientes", variant: "secondary" }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 divide-[var(--color-hairline)] md:divide-x">
          <div className="px-5 py-4">
            <div className="flex items-center gap-2 mb-3">
              <Activity size={12} className="text-text-muted" />
              <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">{t("stale_title")}</p>
              {stalePatients.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setBatchOpen((value) => !value);
                    setApproved(false);
                  }}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-[rgb(var(--color-primary-rgb)/0.28)] bg-[rgb(var(--color-primary-rgb)/0.09)] px-2.5 py-1 text-[10px] font-bold text-brand-primary transition-all hover:-translate-y-0.5 hover:bg-[rgb(var(--color-primary-rgb)/0.14)]"
                >
                  <Sparkles size={11} />
                  Reativar todos
                </button>
              )}
            </div>
            {stalePatients.length === 0 ? (
              <p className="text-xs text-text-muted/70">{t("all_active")}</p>
            ) : (
              <div className="space-y-3">
                {batchOpen && (
                  <div className="relative overflow-hidden rounded-card theme-accent-panel p-3">
                    <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[rgb(var(--color-primary-rgb)/0.14)] blur-3xl" />
                    <div className="relative flex items-start justify-between gap-3">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-primary">
                          <Sparkles size={12} />
                          Apex IA preparou a fila
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-text-muted">
                          Mensagens personalizadas para pacientes parados. Revise, aprove e envie por WhatsApp.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setBatchOpen(false)}
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] text-text-muted transition-colors hover:text-text-primary"
                        aria-label="Fechar reativacao em lote"
                      >
                        <X size={13} />
                      </button>
                    </div>

                    <div className="relative mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                      {reactivationQueue.map((patient) => {
                        const waHref = whatsappHrefWithText(patient.phone, patient.message);
                        return (
                          <div key={patient.id} className="rounded-2xl theme-subpanel-strong p-3">
                            <div className="mb-2 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-text-primary">{patient.name}</p>
                                <p className="text-[10px] text-text-muted">
                                  {patient.days === null ? "Sem check-in registrado" : `${patient.days} dias sem check-in`}
                                </p>
                              </div>
                              {waHref ? (
                                <a
                                  href={waHref}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[rgb(var(--color-primary-rgb)/0.24)] bg-[rgb(var(--color-primary-rgb)/0.08)] px-2.5 text-[10px] font-bold text-brand-primary transition-all hover:-translate-y-0.5"
                                >
                                  <MessageCircle size={12} />
                                  Enviar
                                </a>
                              ) : (
                                <span className="rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] px-2 py-1 text-[9px] font-semibold text-text-muted">
                                  sem telefone
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] leading-relaxed text-text-secondary">{patient.message}</p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="relative mt-3 grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const text = reactivationQueue
                            .map((patient, index) => `${index + 1}. ${patient.name}\n${patient.message}`)
                            .join("\n\n");
                          await navigator.clipboard?.writeText(text);
                          setCopied(true);
                          window.setTimeout(() => setCopied(false), 1500);
                        }}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-pill border border-[var(--theme-border-soft)] bg-[var(--material-control)] px-3 text-xs font-bold text-text-secondary transition-all hover:-translate-y-0.5 hover:text-text-primary"
                      >
                        <Copy size={14} />
                        {copied ? "Copiado" : "Copiar fila"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setApproved(true)}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-pill bg-brand-primary px-3 text-xs font-bold text-on-primary transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgb(var(--color-primary-rgb)/0.18)]"
                      >
                        {approved ? <CheckCircle2 size={14} /> : <Send size={14} />}
                        {approved ? "Fila aprovada" : "Aprovar campanha"}
                      </button>
                    </div>
                  </div>
                )}

                <ul className="space-y-2">
                {stalePatients.map((p) => {
                  const days = daysSince(p.lastCheckin);
                  const priority = priorityFor(days);
                  const waHref = whatsappHref(p.phone);
                  return (
                    <li key={p.id}>
                      <div className="group flex items-center gap-2 rounded-input border border-[var(--color-hairline)] bg-[var(--material-control)] px-2.5 py-2 transition-colors hover:border-brand-primary-soft-30">
                        <Link href={`/pacientes/${p.id}`} className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-text-primary transition-colors group-hover:text-brand-primary">{p.name}</p>
                          <p className="mt-0.5 text-[10px] text-text-muted">{days === null ? t("never") : t("days_short", { days })} sem check-in</p>
                        </Link>
                        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${priority.className}`}>
                          {priority.label}
                        </span>
                        {waHref ? (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand-primary-soft-30 bg-brand-primary-soft-10 text-brand-primary transition-transform hover:scale-105"
                            title="Notificar via WhatsApp"
                          >
                            <MessageCircle size={13} />
                          </a>
                        ) : (
                          <Link
                            href={`/pacientes/${p.id}`}
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--material-card)] text-text-muted transition-colors hover:text-brand-primary"
                            title="Abrir paciente"
                          >
                            <ArrowRight size={13} />
                          </Link>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
              </div>
            )}
          </div>

          <div className="px-5 py-4">
            <div className="flex items-center gap-2 mb-3">
              <FileClock size={12} className="text-text-muted" />
              <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">{t("expiring_title")}</p>
            </div>
            {plansExpiring.length === 0 ? (
              <p className="text-xs text-text-muted/70">{t("no_expiring")}</p>
            ) : (
              <ul className="space-y-2">
                {plansExpiring.map((p) => {
                  const days = daysUntil(p.validUntil);
                  return (
                    <li key={p.id}>
                      <Link href={`/pacientes/${p.id}?tab=overview`} className="group flex items-center gap-3 rounded-input border border-[var(--color-hairline)] bg-[var(--material-control)] px-2.5 py-2 text-sm transition-colors hover:border-brand-primary-soft-30">
                        <div className="flex-1 min-w-0">
                          <p className="text-text-primary text-xs truncate group-hover:text-brand-primary">{p.patientName}</p>
                          <p className="text-text-muted text-[10px] truncate">{p.title}</p>
                        </div>
                        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${days <= 2 ? "border-[rgb(245_135_74/0.32)] bg-[rgb(245_135_74/0.10)] text-[rgb(245_135_74)]" : "border-brand-primary-soft-20 bg-brand-primary-soft-10 text-brand-primary"}`}>
                          {days === 0 ? t("today") : days === 1 ? t("tomorrow") : t("in_days_short", { days })}
                        </span>
                        <ArrowRight size={13} className="shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
