"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  CalendarClock,
  ChevronRight,
  Dumbbell,
  FileText,
  Layers3,
  Plus,
  Sparkles,
  Utensils,
  Zap,
} from "lucide-react";
import { NutritionPlanBuilder, WorkoutPlanBuilder } from "@/components/doctor/prescription-builder";
import { PlanCard, isPlanArchived, type PlanCardData } from "./plan-card";
import { PlanDetailModal } from "./plan-detail-modal";
import { PageHeader } from "@/components/doctor/page-header";
import { HelpContextButton } from "@/components/academy/help-context-button";
import type { PrescriptionTab } from "@/lib/doctor/prescription-access";
import type { Tier } from "@/lib/tiers";

interface Patient {
  id: string;
  profiles: { name: string; avatar_url?: string | null } | { name: string; avatar_url?: string | null }[] | null;
}

interface Props {
  tab: PrescriptionTab;
  allowedTabs: readonly PrescriptionTab[];
  specialty: string | null;
  doctorId: string | null;
  doctorProfileId: string | null;
  patients: Patient[];
  preselectedPatient?: string;
  nutritionPlans: PlanCardData[];
  workoutPlans: PlanCardData[];
  /** Top N nomes de alimentos usados pelo doctor nos últimos 60 dias (lowercase). */
  recentFoodNames?: string[];
  mediaEnabled?: boolean;
  doctorTier?: Tier;
  smartBuilderEnabled?: boolean;
}

type LibraryView = "active" | "archived";

const TEMPLATE_LIBRARY: Record<PrescriptionTab, Array<{ title: string; detail: string; accent: "lime" | "orange" | "purple" }>> = {
  nutrition: [
    { title: "Cutting com preservação", detail: "Déficit controlado, proteína alta e aderência.", accent: "lime" },
    { title: "Low carb metabólico", detail: "Controle glicêmico com substituições simples.", accent: "orange" },
    { title: "Performance esportiva", detail: "Macros periodizados para treino intenso.", accent: "purple" },
  ],
  workout: [
    { title: "Upper/Lower 4x", detail: "Semana enxuta com volume progressivo.", accent: "lime" },
    { title: "Cardio + recovery", detail: "Condicionamento sem quebrar recuperação.", accent: "purple" },
    { title: "Força base", detail: "Cargas estáveis e progressão técnica.", accent: "orange" },
  ],
};

function pageTitleFor(specialty: string | null, allowedTabs: readonly PrescriptionTab[]): string {
  if (allowedTabs.length === 2) return "Prescrições";
  if (specialty === "fisioterapeuta") return "Condutas";
  if (allowedTabs[0] === "nutrition") return "Dietas";
  if (allowedTabs[0] === "workout") return "Treinos";
  return "Prescrições";
}

function tabLabel(tab: PrescriptionTab) {
  return tab === "nutrition" ? "Nutrição" : "Treino";
}

function planNoun(tab: PrescriptionTab) {
  return tab === "nutrition" ? "plano nutricional" : "plano de treino";
}

function startOfDay(input: Date | string) {
  if (input instanceof Date) {
    return new Date(input.getFullYear(), input.getMonth(), input.getDate());
  }

  const [year, month, day] = input.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return new Date(input);
  return new Date(year, month - 1, day);
}

function daysUntil(date: string | null | undefined) {
  if (!date) return null;
  const diff = startOfDay(date).getTime() - startOfDay(new Date()).getTime();
  return Math.ceil(diff / 86_400_000);
}

function patientInitial(name: string) {
  const clean = name.replace(/^-\s*/, "").trim();
  return clean ? clean.charAt(0).toUpperCase() : "P";
}

function sortPlans(a: PlanCardData, b: PlanCardData) {
  const aDate = new Date(a.validUntil ?? a.createdAt).getTime();
  const bDate = new Date(b.validUntil ?? b.createdAt).getTime();
  return bDate - aDate;
}

function StatPill({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3 py-2">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">{label}</p>
      <p className="mt-1 text-lg font-extrabold leading-none text-text-primary">{value}</p>
    </div>
  );
}

function MiniPatientAvatar({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  return (
    <div className="relative h-9 w-9 overflow-hidden rounded-2xl border border-white/15 bg-white/[0.055] shadow-[0_14px_34px_rgba(0,0,0,0.24)]">
      <span className="absolute inset-0 grid place-items-center text-xs font-extrabold text-text-primary">{patientInitial(name)}</span>
      {avatarUrl && (
        <img
          src={avatarUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      )}
      <span className="pointer-events-none absolute inset-0 rounded-2xl bg-[linear-gradient(145deg,rgba(255,255,255,0.22),transparent_42%,rgba(0,0,0,0.16))]" />
    </div>
  );
}

function TemplateAccent({ accent }: { accent: "lime" | "orange" | "purple" }) {
  const color =
    accent === "lime"
      ? "rgb(var(--color-primary-rgb))"
      : accent === "orange"
        ? "rgb(251 146 60)"
        : "rgb(168 85 247)";

  return (
    <div className="relative h-10 w-10 rounded-2xl border border-white/10 bg-white/[0.04]">
      <div className="absolute inset-2 rounded-xl" style={{ background: `${color}22`, boxShadow: `0 0 24px ${color}44` }} />
      <Sparkles className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" size={16} style={{ color }} />
    </div>
  );
}

export function PrescriptionsManager({
  tab: initialTab,
  allowedTabs,
  specialty,
  doctorId,
  doctorProfileId,
  patients,
  preselectedPatient,
  nutritionPlans,
  workoutPlans,
  recentFoodNames,
  mediaEnabled = false,
  doctorTier = "master",
  smartBuilderEnabled = false,
}: Props) {
  const [tab, setTab] = useState<PrescriptionTab>(initialTab);
  const [libraryView, setLibraryView] = useState<LibraryView>("active");
  const [builderOpen, setBuilderOpen] = useState(!!preselectedPatient);
  const [detailPlan, setDetailPlan] = useState<{ id: string; type: PrescriptionTab } | null>(null);
  const [templateHint, setTemplateHint] = useState<string | null>(null);

  const showSwitcher = allowedTabs.length > 1;
  const pageTitle = pageTitleFor(specialty, allowedTabs);
  const allPlans = tab === "nutrition" ? nutritionPlans : workoutPlans;

  const groupedPlans = useMemo(() => {
    const active = allPlans.filter((plan) => !isPlanArchived(plan)).sort(sortPlans);
    const archived = allPlans.filter(isPlanArchived).sort(sortPlans);
    return { active, archived };
  }, [allPlans]);

  const visiblePlans = libraryView === "active" ? groupedPlans.active : groupedPlans.archived;
  const activePlanPatients = useMemo(() => {
    const seen = new Set<string>();

    return groupedPlans.active
      .filter((plan) => {
        const key = plan.patientName.trim().toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 5);
  }, [groupedPlans.active]);
  const expiringPlans = groupedPlans.active
    .filter((plan) => {
      const left = daysUntil(plan.validUntil);
      return left !== null && left >= 0 && left <= 7;
    })
    .sort((a, b) => (daysUntil(a.validUntil) ?? 99) - (daysUntil(b.validUntil) ?? 99));

  const subtitle = `${groupedPlans.active.length} em vigência · ${groupedPlans.archived.length} arquivados · ${expiringPlans.length} renovação${expiringPlans.length === 1 ? "" : "ões"} próxima${expiringPlans.length === 1 ? "" : "s"}`;

  function openTemplate(title: string) {
    setTemplateHint(`Modelo selecionado: ${title}. Abra a prescrição e ajuste paciente, datas e metas.`);
    setBuilderOpen(true);
    window.setTimeout(() => setTemplateHint(null), 3600);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle}
        subtitle={subtitle}
        titleAccessory={<HelpContextButton menu="prescricoes" />}
        actions={
          <button
            onClick={() => setBuilderOpen((value) => !value)}
            className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-4 py-2.5 text-xs font-bold text-on-primary shadow-[0_18px_40px_rgb(var(--color-primary-rgb)/0.18)] transition-all active:scale-[0.98] hover:-translate-y-0.5"
          >
            <Plus size={14} />
            {builderOpen ? "Ocultar builder" : `Nova ${tab === "nutrition" ? "prescrição" : "prescrição de treino"}`}
          </button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="relative overflow-hidden rounded-[30px] border border-[rgb(var(--color-primary-rgb)/0.18)] bg-[linear-gradient(135deg,rgb(var(--color-primary-rgb)/0.12),rgba(255,255,255,0.045)_42%,rgba(0,0,0,0.16))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_28px_90px_rgba(0,0,0,0.28)] backdrop-blur-xl">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[rgb(var(--color-primary-rgb)/0.14)] blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-primary">
                <CalendarClock size={13} />
                Renovação inteligente
              </div>
              <h2 className="max-w-xl text-2xl font-extrabold leading-tight text-text-primary">
                {expiringPlans.length > 0
                  ? `${expiringPlans.length} plano${expiringPlans.length === 1 ? "" : "s"} expira${expiringPlans.length === 1 ? "" : "m"} esta semana.`
                  : "Biblioteca em vigência limpa e pronta para ação."}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
                {expiringPlans.length > 0
                  ? expiringPlans
                      .slice(0, 3)
                      .map((plan) => `${plan.patientName} (${daysUntil(plan.validUntil)}d)`)
                      .join(" · ")
                  : "Os arquivados ficam guardados fora da grade principal. A visão inicial mostra apenas o que ainda está rodando."}
              </p>
              {activePlanPatients.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <div className="flex -space-x-2">
                    {activePlanPatients.map((plan) => (
                      <MiniPatientAvatar key={`${plan.id}-${plan.patientName}`} name={plan.patientName} avatarUrl={plan.patientAvatarUrl} />
                    ))}
                  </div>
                  <p className="text-xs font-semibold text-text-muted">
                    {activePlanPatients.length} paciente{activePlanPatients.length === 1 ? "" : "s"} em acompanhamento ativo
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 md:min-w-[260px]">
              <StatPill label="ativos" value={groupedPlans.active.length} />
              <StatPill label="vencem" value={expiringPlans.length} />
              <StatPill label="arquivo" value={groupedPlans.archived.length} />
            </div>
          </div>
        </section>

        <section className="rounded-[30px] border border-white/[0.08] bg-white/[0.035] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-text-muted">
                <Layers3 size={13} className="text-brand-primary" />
                Meus modelos base
              </div>
              <p className="text-sm font-bold text-text-primary">Arranque rápido sem começar do zero.</p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">
              {tabLabel(tab)}
            </span>
          </div>

          <div className="space-y-2">
            {TEMPLATE_LIBRARY[tab].map((template) => (
              <button
                key={template.title}
                type="button"
                draggable
                onClick={() => openTemplate(template.title)}
                className="group/template flex w-full items-center gap-3 rounded-2xl border border-white/[0.07] bg-black/20 p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[rgb(var(--color-primary-rgb)/0.28)] hover:bg-white/[0.055]"
              >
                <TemplateAccent accent={template.accent} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-text-primary">{template.title}</span>
                  <span className="mt-0.5 block truncate text-xs text-text-muted">{template.detail}</span>
                </span>
                <ChevronRight size={15} className="text-text-muted transition-transform group-hover/template:translate-x-0.5 group-hover/template:text-brand-primary" />
              </button>
            ))}
          </div>
        </section>
      </div>

      {showSwitcher && (
        <div className="inline-flex rounded-2xl border border-white/[0.08] bg-white/[0.035] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <button
            onClick={() => {
              setTab("nutrition");
              setLibraryView("active");
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${tab === "nutrition" ? "bg-brand-primary text-on-primary" : "text-text-muted hover:text-text-primary"}`}
          >
            <Utensils size={13} />
            Nutrição
            <span className={tab === "nutrition" ? "text-on-primary/75" : "text-text-muted/70"}>{nutritionPlans.length}</span>
          </button>
          <button
            onClick={() => {
              setTab("workout");
              setLibraryView("active");
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${tab === "workout" ? "bg-brand-primary text-on-primary" : "text-text-muted hover:text-text-primary"}`}
          >
            <Dumbbell size={13} />
            Treino
            <span className={tab === "workout" ? "text-on-primary/75" : "text-text-muted/70"}>{workoutPlans.length}</span>
          </button>
        </div>
      )}

      {templateHint && (
        <div className="rounded-2xl border border-[rgb(var(--color-primary-rgb)/0.2)] bg-[rgb(var(--color-primary-rgb)/0.09)] px-4 py-3 text-xs font-medium text-brand-primary">
          {templateHint}
        </div>
      )}

      {builderOpen && (
        <section className="overflow-hidden rounded-[30px] border border-white/[0.08] bg-[linear-gradient(145deg,rgba(255,255,255,0.06),rgba(255,255,255,0.025))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
          <div className="mb-5 flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl border border-[rgb(var(--color-primary-rgb)/0.2)] bg-[rgb(var(--color-primary-rgb)/0.1)]">
              {tab === "nutrition" ? <Utensils size={16} className="text-brand-primary" /> : <Dumbbell size={16} className="text-brand-primary" />}
            </div>
            <div>
              <p className="text-sm font-bold text-text-primary">{tab === "nutrition" ? "Novo plano nutricional" : "Novo plano de treino"}</p>
              <p className="text-xs text-text-muted">Use pacientes, datas e metas para gerar uma prescrição pronta para revisão.</p>
            </div>
          </div>

          {tab === "nutrition" ? (
            <NutritionPlanBuilder doctorId={doctorId} patients={patients} preselectedPatientId={preselectedPatient} recentFoodNames={recentFoodNames} />
          ) : (
            <WorkoutPlanBuilder
              doctorProfileId={doctorProfileId}
              patients={patients}
              preselectedPatientId={preselectedPatient}
              mediaEnabled={mediaEnabled}
              doctorTier={doctorTier}
              smartBuilderEnabled={smartBuilderEnabled}
            />
          )}
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-text-muted">
              <FileText size={13} className="text-brand-primary" />
              Biblioteca clínica
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-text-primary">
              {libraryView === "active" ? "Planos em vigência" : "Arquivo de planos"}
            </h2>
          </div>

          <div className="inline-flex rounded-2xl border border-white/[0.08] bg-white/[0.035] p-1">
            <button
              onClick={() => setLibraryView("active")}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${libraryView === "active" ? "bg-brand-primary text-on-primary" : "text-text-muted hover:text-text-primary"}`}
            >
              Ativos {groupedPlans.active.length}
            </button>
            <button
              onClick={() => setLibraryView("archived")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${libraryView === "archived" ? "bg-white/10 text-text-primary" : "text-text-muted hover:text-text-primary"}`}
            >
              <Archive size={12} />
              Arquivados {groupedPlans.archived.length}
            </button>
          </div>
        </div>

        {visiblePlans.length === 0 ? (
          <div className="relative overflow-hidden rounded-[30px] border border-white/[0.08] bg-white/[0.035] p-10 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-[rgb(var(--color-primary-rgb)/0.18)] bg-[rgb(var(--color-primary-rgb)/0.1)]">
              <Zap size={20} className="text-brand-primary" />
            </div>
            <p className="text-base font-bold text-text-primary">
              {libraryView === "active" ? `Nenhum ${planNoun(tab)} em vigência.` : "Nenhum plano arquivado ainda."}
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
              {libraryView === "active"
                ? "Crie uma prescrição nova ou use um dos modelos base para colocar o paciente em movimento."
                : "Quando um plano for arquivado, ele aparece aqui sem poluir a rotina ativa."}
            </p>
            {libraryView === "active" && (
              <button
                onClick={() => setBuilderOpen(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-primary px-4 py-2.5 text-xs font-bold text-on-primary transition-transform active:scale-[0.98]"
              >
                <Plus size={14} />
                Criar prescrição
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {visiblePlans.map((plan, index) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                planType={tab}
                index={index}
                onView={() => setDetailPlan({ id: plan.id, type: tab })}
              />
            ))}
          </div>
        )}
      </section>

      <PlanDetailModal
        open={detailPlan !== null}
        onClose={() => setDetailPlan(null)}
        planId={detailPlan?.id ?? null}
        planType={detailPlan?.type ?? null}
      />

      <style jsx global>{`
        @keyframes prescription-card-in {
          from {
            opacity: 0;
            transform: translateY(14px) scale(0.985);
            filter: blur(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
        }
      `}</style>
    </div>
  );
}
