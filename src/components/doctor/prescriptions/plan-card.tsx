"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  CalendarClock,
  Copy,
  Dumbbell,
  Eye,
  Loader2,
  MessageCircle,
  MoreVertical,
  Trash2,
  Utensils,
} from "lucide-react";

export type PlanCardData = {
  id: string;
  title: string;
  patientName: string;
  patientAvatarUrl?: string | null;
  createdAt: string;
  validFrom?: string | null;
  validUntil?: string | null;
  itemsCount: number;
  itemsLabel: string;
  source?: string | null;
  targets?: {
    kcal?: number | null;
    protein_g?: number | null;
    carbs_g?: number | null;
    fat_g?: number | null;
  } | null;
};

interface Props {
  plan: PlanCardData;
  planType: "nutrition" | "workout";
  index?: number;
  onView: () => void;
  onArchived?: () => void;
  onDuplicated?: (newPlanId: string) => void;
  onDeleted?: () => void;
  onSent?: () => void;
}

type Timing = {
  progress: number | null;
  label: string;
  status: "active" | "ending" | "archived" | "continuous";
};

async function callApi(body: Record<string, unknown>) {
  const res = await fetch("/api/prescricoes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Erro");
  return data;
}

export function isPlanArchived(plan: PlanCardData) {
  if (plan.title.startsWith("[Arquivado]")) return true;
  if (!plan.validUntil) return false;
  return startOfDay(plan.validUntil).getTime() < startOfDay(new Date()).getTime();
}

function startOfDay(input: Date | string) {
  if (input instanceof Date) {
    return new Date(input.getFullYear(), input.getMonth(), input.getDate());
  }

  const [year, month, day] = input.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return new Date(input);
  return new Date(year, month - 1, day);
}

function formatDate(date: string | null | undefined) {
  if (!date) return null;
  return startOfDay(date).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function cleanTitle(title: string) {
  return title.replace(/^\[Arquivado\]\s*/i, "").trim();
}

function getTiming(plan: PlanCardData, archived: boolean): Timing {
  if (archived) {
    return {
      progress: 100,
      label: "Arquivado",
      status: "archived",
    };
  }

  if (!plan.validFrom || !plan.validUntil) {
    return {
      progress: null,
      label: plan.validFrom ? `Ativo desde ${formatDate(plan.validFrom)}` : "Plano contínuo",
      status: "continuous",
    };
  }

  const today = startOfDay(new Date()).getTime();
  const start = startOfDay(plan.validFrom).getTime();
  const end = startOfDay(plan.validUntil).getTime();
  const totalDays = Math.max(1, Math.ceil((end - start) / 86_400_000) + 1);
  const elapsedDays = Math.min(totalDays, Math.max(0, Math.ceil((today - start) / 86_400_000) + 1));
  const daysLeft = Math.max(0, Math.ceil((end - today) / 86_400_000));
  const progress = Math.round((elapsedDays / totalDays) * 100);

  return {
    progress,
    label: daysLeft === 0 ? "vence hoje" : `${daysLeft} dia${daysLeft === 1 ? "" : "s"} restantes`,
    status: daysLeft <= 7 ? "ending" : "active",
  };
}

function getMacroDistribution(targets: PlanCardData["targets"]) {
  const protein = Number(targets?.protein_g) || 0;
  const carbs = Number(targets?.carbs_g) || 0;
  const fat = Number(targets?.fat_g) || 0;
  const total = protein * 4 + carbs * 4 + fat * 9;

  if (total <= 0) {
    return {
      proteinPct: 34,
      carbsPct: 42,
      fatPct: 24,
      hasTargets: false,
    };
  }

  return {
    proteinPct: Math.round((protein * 4 / total) * 100),
    carbsPct: Math.round((carbs * 4 / total) * 100),
    fatPct: Math.round((fat * 9 / total) * 100),
    hasTargets: true,
  };
}

function patientInitial(name: string) {
  const clean = name.replace(/^-\s*/, "").trim();
  return clean ? clean.charAt(0).toUpperCase() : "P";
}

function PlanSignal({ plan, planType }: { plan: PlanCardData; planType: "nutrition" | "workout" }) {
  const macros = getMacroDistribution(plan.targets);
  const first = macros.proteinPct;
  const second = macros.proteinPct + macros.carbsPct;
  const ringBackground =
    planType === "nutrition"
      ? `conic-gradient(
          rgb(var(--color-primary-rgb)) 0 ${first}%,
          rgb(251 146 60) ${first}% ${second}%,
          rgb(168 85 247) ${second}% 100%
        )`
      : "linear-gradient(135deg, rgb(var(--color-primary-rgb)), rgb(168 85 247) 54%, rgb(251 146 60))";

  return (
    <div className="relative h-[70px] w-[70px] shrink-0 transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105">
      <div className="absolute -inset-2 rounded-[28px] bg-[rgb(var(--color-primary-rgb)/0.14)] opacity-60 blur-xl transition-opacity duration-300 group-hover:opacity-100" />
      <div
        className="relative h-full w-full rounded-[26px] p-[3px] shadow-[0_24px_70px_rgba(0,0,0,0.42)]"
        style={{ background: ringBackground }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[23px] border border-white/10 bg-[radial-gradient(circle_at_35%_18%,rgba(255,255,255,0.18),transparent_34%),rgba(0,0,0,0.76)] backdrop-blur-md">
          <span className="absolute inset-0 grid place-items-center text-xl font-extrabold text-text-primary">
            {patientInitial(plan.patientName)}
          </span>
          {plan.patientAvatarUrl && (
            <img
              src={plan.patientAvatarUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(145deg,rgba(255,255,255,0.22),transparent_36%,rgba(0,0,0,0.18))]" />
        </div>
      </div>
      <div className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-2xl border border-white/15 bg-black/75 text-brand-primary shadow-[0_10px_24px_rgba(0,0,0,0.45)] backdrop-blur-xl">
        {planType === "nutrition" ? <Utensils size={14} /> : <Dumbbell size={14} />}
      </div>
      {planType === "nutrition" && !macros.hasTargets && (
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/10 bg-black/75 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.14em] text-text-muted">
          estimado
        </div>
      )}
    </div>
  );
}

function QuickActionButton({
  title,
  disabled,
  onClick,
  children,
}: {
  title: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-text-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[rgb(var(--color-primary-rgb)/0.45)] hover:bg-[rgb(var(--color-primary-rgb)/0.14)] hover:text-brand-primary disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export function PlanCard({
  plan,
  planType,
  index = 0,
  onArchived,
  onDuplicated,
  onDeleted,
  onSent,
  onView,
}: Props) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const isArchived = isPlanArchived(plan);
  const timing = useMemo(() => getTiming(plan, isArchived), [plan, isArchived]);
  const macros = useMemo(() => getMacroDistribution(plan.targets), [plan.targets]);
  const sourceLabel = plan.source === "ai" ? "Apex" : null;
  const periodLabel = plan.validFrom
    ? `${formatDate(plan.validFrom)}${plan.validUntil ? ` - ${formatDate(plan.validUntil)}` : ""}`
    : `Criado em ${formatDate(plan.createdAt)}`;

  async function run(action: "duplicate" | "archive" | "delete" | "send_whatsapp") {
    setError(null);
    setInfo(null);
    setBusy(action);
    setMenuOpen(false);

    try {
      const data = await callApi({ action, plan_type: planType, plan_id: plan.id });
      if (action === "duplicate") {
        onDuplicated?.(data.new_plan_id);
        setInfo("Plano duplicado.");
      } else if (action === "archive") {
        onArchived?.();
        setInfo("Plano arquivado.");
      } else if (action === "delete") {
        onDeleted?.();
      } else if (action === "send_whatsapp") {
        onSent?.();
        setInfo("Enviado no WhatsApp.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro");
    } finally {
      setBusy(null);
      if (action !== "delete") setTimeout(() => setInfo(null), 2500);
    }
  }

  async function handleDelete() {
    if (!confirm(`Apagar permanentemente "${cleanTitle(plan.title)}"?`)) return;
    await run("delete");
  }

  return (
    <article
      className={[
        "group relative min-h-[190px] overflow-hidden rounded-[28px] border p-5",
        "bg-[linear-gradient(145deg,rgba(255,255,255,0.075),rgba(255,255,255,0.025)_42%,rgba(0,0,0,0.16))]",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_70px_rgba(0,0,0,0.26)] backdrop-blur-xl",
        "transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.012] hover:border-[rgb(var(--color-primary-rgb)/0.5)] hover:shadow-[0_34px_90px_rgb(var(--color-primary-rgb)/0.11)]",
        isArchived
          ? "border-white/[0.07] opacity-65"
          : timing.status === "ending"
            ? "border-orange-300/25"
            : "border-[rgb(var(--color-primary-rgb)/0.18)]",
      ].join(" ")}
      style={{ animation: "prescription-card-in 420ms ease both", animationDelay: `${Math.min(index * 55, 360)}ms` }}
    >
      <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[rgb(var(--color-primary-rgb)/0.12)] blur-3xl transition-opacity duration-300 group-hover:opacity-100" />
      <div className="pointer-events-none absolute inset-x-6 bottom-0 h-px bg-gradient-to-r from-transparent via-[rgb(var(--color-primary-rgb)/0.35)] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <div className="relative z-10 flex h-full flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2">
              <span
                className={[
                  "h-2 w-2 rounded-full shadow-[0_0_16px_currentColor]",
                  isArchived ? "bg-white/35 text-white/35" : timing.status === "ending" ? "bg-orange-300 text-orange-300" : "bg-brand-primary text-brand-primary",
                ].join(" ")}
              />
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-muted">
                {isArchived ? "Arquivo clínico" : timing.status === "ending" ? "Renovação próxima" : "Em vigência"}
              </span>
              {sourceLabel && (
                <span className="rounded-full border border-orange-300/20 bg-orange-300/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-orange-200">
                  {sourceLabel}
                </span>
              )}
            </div>

            <h2 className="max-w-[24rem] text-[15px] font-bold leading-snug text-text-primary md:text-base">
              {cleanTitle(plan.title)}
            </h2>
            <p className="mt-2 text-sm text-text-muted">
              {plan.patientName} <span className="text-text-muted/40">·</span> {plan.itemsCount} {plan.itemsLabel}
            </p>
          </div>

          <PlanSignal plan={plan} planType={planType} />
        </div>

        <div className="mt-auto space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock size={12} className="text-brand-primary" />
              {periodLabel}
            </span>
            <span
              className={[
                "rounded-full border px-2.5 py-1 font-semibold",
                timing.status === "ending"
                  ? "border-orange-300/25 bg-orange-300/10 text-orange-200"
                  : "border-white/10 bg-white/[0.04] text-text-muted",
              ].join(" ")}
            >
              {timing.label}
            </span>
          </div>

          {planType === "nutrition" && (
            <div className="grid grid-cols-4 gap-2 rounded-2xl border border-white/[0.07] bg-black/20 p-2 text-center">
              <MacroValue label="P" value={`${macros.proteinPct}%`} color="text-brand-primary" />
              <MacroValue label="C" value={`${macros.carbsPct}%`} color="text-orange-300" />
              <MacroValue label="G" value={`${macros.fatPct}%`} color="text-purple-300" />
              <MacroValue label="KCAL" value={plan.targets?.kcal ? `${Math.round(plan.targets.kcal)}` : "-"} color="text-text-primary" />
            </div>
          )}

          {timing.progress !== null && (
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className={[
                  "h-full rounded-full transition-all duration-500",
                  isArchived
                    ? "bg-white/25"
                    : timing.status === "ending"
                      ? "bg-gradient-to-r from-orange-300 to-brand-primary"
                      : "bg-gradient-to-r from-brand-primary to-[#69f5bd]",
                ].join(" ")}
                style={{ width: `${Math.max(4, Math.min(100, timing.progress))}%` }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="absolute right-4 top-4 z-20 flex translate-x-2 items-center gap-1 rounded-full border border-white/10 bg-black/40 p-1 opacity-100 shadow-2xl backdrop-blur-xl transition-all duration-300 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
        <QuickActionButton title="Visualização rápida" onClick={onView}>
          <Eye size={14} />
        </QuickActionButton>
        <QuickActionButton title="Enviar pelo WhatsApp" disabled={busy !== null || isArchived} onClick={() => run("send_whatsapp")}>
          {busy === "send_whatsapp" ? <Loader2 size={14} className="animate-spin" /> : <MessageCircle size={14} />}
        </QuickActionButton>
        <QuickActionButton title="Duplicar plano" disabled={busy !== null} onClick={() => run("duplicate")}>
          {busy === "duplicate" ? <Loader2 size={14} className="animate-spin" /> : <Copy size={14} />}
        </QuickActionButton>

        <div className="relative">
          <QuickActionButton title="Mais ações" disabled={busy !== null} onClick={() => setMenuOpen((value) => !value)}>
            <MoreVertical size={14} />
          </QuickActionButton>
          {menuOpen && (
            <>
              <button className="fixed inset-0 z-40 cursor-default" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" />
              <div className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-white/10 bg-[#090909]/95 shadow-2xl backdrop-blur-xl">
                {!isArchived && (
                  <button
                    onClick={() => run("archive")}
                    disabled={busy !== null}
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-xs text-text-primary transition-colors hover:bg-white/[0.06] disabled:opacity-40"
                  >
                    <Archive size={12} />
                    Arquivar
                  </button>
                )}
                <button
                  onClick={handleDelete}
                  disabled={busy !== null}
                  className="flex w-full items-center gap-2 px-3 py-2.5 text-xs text-danger transition-colors hover:bg-danger/10 disabled:opacity-40"
                >
                  <Trash2 size={12} />
                  Apagar
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {(error || info) && (
        <div className="absolute bottom-4 left-5 right-5 z-30 rounded-2xl border border-white/10 bg-black/80 px-3 py-2 text-[11px] backdrop-blur-xl">
          <span className={error ? "text-danger" : "text-brand-primary"}>{error ?? info}</span>
        </div>
      )}
    </article>
  );
}

function MacroValue({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div>
      <p className={`text-sm font-extrabold leading-none ${color}`}>{value}</p>
      <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.14em] text-text-muted">{label}</p>
    </div>
  );
}
