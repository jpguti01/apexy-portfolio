"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Activity, BookOpen, Camera, ClipboardList, CreditCard, Dumbbell, Flame,
  FileCheck, History, LayoutDashboard, Lightbulb, Pill, Ruler, Stethoscope, TestTube, Utensils, Dna,
  type LucideIcon,
} from "lucide-react";
import type { Tables } from "@/types/database";
import type { Checkpoint } from "@/lib/cockpit/checkpoints";
import type { MacroTotals } from "@/lib/cockpit/macros";
import type { CheckinRow } from "@/lib/adesao/score";
import { OverviewSection } from "./sections/overview-section";
import { AnamneseSection } from "./sections/anamnese-section";
import { AntropometriaSection } from "./sections/antropometria-section";
import { EnergySection } from "./sections/energy-section";
import { ConsultationsSection } from "./sections/consultations-section";
import { FirstContactBanner } from "./first-contact-banner";
import { GuidelinesSection } from "./sections/guidelines-section";
import { SupplementsSection } from "./sections/supplements-section";
import { ExamsSection } from "./sections/exams-section";
import { PhotosSection } from "./sections/photos-section";
import { PlanoAlimentarSection } from "./sections/plano-alimentar-section";
import { TreinoSection } from "./sections/treino-section";
import { PagamentosSection } from "./sections/pagamentos-section";
import { MealPhotosSection, type DoctorMealLog } from "./sections/meal-photos-section";
import { HormoneCareSection } from "./sections/hormone-care-section";
import { PatientTimelineSection, type PatientTimelineEvent } from "./sections/patient-timeline-section";
import {
  MedicalRecordSection,
  type MedicalAuditSummary,
  type MedicalDocumentSummary,
  type MedicalEncounterSummary,
} from "./sections/medical-record-section";

export type PatientInfo = {
  age: number | null; weight: number | null; sex: string | null;
  observations: string | null; goal: string | null;
  latestBodyComp: Tables<"body_compositions"> | null;
};

type Props = {
  patientId: string; doctorId: string; doctorSpecialty: string | null;
  patientName?: string;
  patientContraindications?: string[];
  patientInfo: PatientInfo;
  checkins: CheckinRow[];
  bodyComps: Tables<"body_compositions">[];
  appointments: Array<{ id: string; type: string; status: string; created_at: string }>;
  anamnese: Tables<"anamneses"> | null;
  energyCalcs: Tables<"energy_calculations">[];
  consultations: Tables<"consultations">[];
  guidelines: Tables<"guidelines">[];
  supplements: Tables<"supplements">[];
  exams: Tables<"lab_exams">[];
  photos: Array<Tables<"progress_photos"> & { signed_url: string | null }>;
  plans: Array<{ id: string; title: string; valid_from: string; valid_until: string | null }>;
  workoutData?: {
    plans: Array<{
      id: string;
      title: string;
      description: string | null;
      day_of_week: string | null;
      created_at: string | null;
      created_by: string | null;
      exercise_count: number;
    }>;
    completions: Array<{
      id: string;
      plan_id: string | null;
      date: string | null;
      duration_min: number | null;
      completed_at: string | null;
      title: string | null;
    }>;
  } | null;
  payments?: Array<{
    id: string;
    amount: number;
    status: string;
    paid_at: string | null;
    created_at: string;
    abacatepay_link: string | null;
    abacatepay_id?: string | null;
    appointments:
      | { id: string; type: string }
      | { id: string; type: string }[]
      | null;
  }>;
  cockpitData?: {
    todayStr: string;
    streakDays: number;
    score30dPct: number;
    score30dDelta: number;
    weightDelta7d: number | null;
    avgSleep30dHours: number | null;
    startDate: string | null;
    weeksActive: number | null;
    activePlanTitle: string | null;
    checkpoints: Checkpoint[];
    macroTotals: MacroTotals | null;
    junctionConnected: boolean;
  };
  mealLogs?: DoctorMealLog[];
  medicalRecord?: {
    encounters: MedicalEncounterSummary[];
    documents: MedicalDocumentSummary[];
    audit: MedicalAuditSummary[];
  };
  timelineEvents?: PatientTimelineEvent[];
};

type TabGroup = "primario" | "clinico";
type Tab = {
  id:
    | "overview" | "timeline" | "plano" | "refeicoes" | "treino" | "exames" | "hormones" | "pagamentos"
    | "anamnese" | "energy" | "antropometria" | "supplements"
    | "guidelines" | "consultations" | "medical" | "photos";
  label: string; icon: LucideIcon; group: TabGroup;
};

const TABS: Tab[] = [
  { id: "overview",      label: "Visão geral",     icon: LayoutDashboard, group: "primario" },
  { id: "timeline",      label: "Timeline 360",    icon: History,         group: "primario" },
  { id: "plano",         label: "Plano alimentar", icon: Utensils,        group: "primario" },
  { id: "refeicoes",     label: "Refeições",       icon: Camera,          group: "primario" },
  { id: "treino",        label: "Treino",          icon: Dumbbell,        group: "primario" },
  { id: "exames",        label: "Exames",          icon: TestTube,        group: "primario" },
  { id: "hormones",      label: "Hormonal",        icon: Dna,             group: "primario" },
  { id: "pagamentos",    label: "Pagamentos",      icon: CreditCard,      group: "primario" },

  { id: "anamnese",      label: "Anamnese",        icon: ClipboardList,   group: "clinico" },
  { id: "energy",        label: "Energético",      icon: Flame,           group: "clinico" },
  { id: "antropometria", label: "Antropometria",   icon: Ruler,           group: "clinico" },
  { id: "supplements",   label: "Suplementos",     icon: Pill,            group: "clinico" },
  { id: "guidelines",    label: "Orientações",     icon: Lightbulb,       group: "clinico" },
  { id: "consultations", label: "Consultas",       icon: Stethoscope,     group: "clinico" },
  { id: "medical",       label: "Prontuário",      icon: FileCheck,       group: "clinico" },
  { id: "photos",        label: "Fotos",           icon: Camera,          group: "clinico" },
];

type TabId = Tab["id"];
const GROUP_LABEL: Record<TabGroup, string> = { primario: "Operação", clinico: "Clínico" };
const GROUP_ORDER: TabGroup[] = ["primario", "clinico"];

export function PatientProfileShell(props: Props) {
  const tHormone = useTranslations("hormone-care");
  const [tab, setTab] = useState<TabId>("overview");

  const showFirstContact =
    !props.anamnese && props.consultations.length === 0 && !!props.patientName;

  return (
    <div className="space-y-5">
      {showFirstContact && (
        <FirstContactBanner
          patientName={props.patientName!}
          onAnamnese={() => setTab("anamnese")}
          onConsultation={() => setTab("consultations")}
        />
      )}
      <div className="bg-surface rounded-card border border-[var(--color-border)] p-2 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {GROUP_ORDER.map((group, groupIdx) => {
            const groupTabs = TABS.filter((t) => t.group === group);
            if (groupTabs.length === 0) return null;
            return (
              <div key={group} className="flex items-center gap-1">
                {groupIdx > 0 && <span className="w-px h-5 bg-[var(--material-active)] mx-1" aria-hidden />}
                <span className="text-[9px] font-semibold text-text-muted/60 uppercase tracking-widest px-2 hidden md:inline" aria-label={GROUP_LABEL[group]}>
                  {GROUP_LABEL[group]}
                </span>
                {groupTabs.map((t) => {
                  const Icon = t.icon;
                  const isActive = tab === t.id;
                  return (
                    <button key={t.id} onClick={() => setTab(t.id)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-input text-xs font-medium transition-all active:scale-[0.97] ${isActive ? "bg-brand-primary text-on-primary shadow-[0_0_20px_-8px_rgba(212,245,106,0.6)]" : "text-text-muted hover:text-text-primary hover:bg-[var(--material-control)]"}`}>
                      <Icon size={13} strokeWidth={isActive ? 2 : 1.8} />{t.id === "hormones" ? tHormone("nav") : t.label}
                    </button>
                  );
                })}
              </div>
            );
          })}

          {props.checkins.length > 0 && (
            <div className="ml-auto pl-2 flex items-center gap-1.5 text-[10px] text-text-muted/70">
              <Activity size={11} /><span className="whitespace-nowrap">{props.checkins.length} check-ins recentes</span>
            </div>
          )}
          {props.plans.length > 0 && (
            <div className="flex items-center gap-1.5 text-[10px] text-text-muted/70">
              <BookOpen size={11} /><span className="whitespace-nowrap">{props.plans.length} {props.plans.length === 1 ? "plano" : "planos"}</span>
            </div>
          )}
        </div>
      </div>

      {tab === "overview" && props.cockpitData && (
        <OverviewSection
          patientId={props.patientId}
          doctorId={props.doctorId}
          todayStr={props.cockpitData.todayStr}
          streakDays={props.cockpitData.streakDays}
          checkins={props.checkins}
          bodyComps={props.bodyComps}
          checkpoints={props.cockpitData.checkpoints}
          macroTotals={props.cockpitData.macroTotals}
          junctionConnected={props.cockpitData.junctionConnected}
        />
      )}
      {tab === "overview" && !props.cockpitData && (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-8 text-center">
          <p className="text-sm text-text-muted">Cockpit data não disponível.</p>
        </div>
      )}
      {tab === "timeline" && <PatientTimelineSection events={props.timelineEvents ?? []} />}
      {tab === "plano" && <PlanoAlimentarSection patientId={props.patientId} plans={props.plans} />}
      {tab === "refeicoes" && <MealPhotosSection mealLogs={props.mealLogs ?? []} /> }
      {tab === "treino" && <TreinoSection patientId={props.patientId} doctorId={props.doctorId} doctorSpecialty={props.doctorSpecialty} workoutData={props.workoutData ?? null} contraindications={props.patientContraindications ?? []} />}
      {tab === "exames" && <ExamsSection patientId={props.patientId} doctorId={props.doctorId} initial={props.exams} />}
      {tab === "hormones" && <HormoneCareSection patientId={props.patientId} />}
      {tab === "pagamentos" && <PagamentosSection patientId={props.patientId} payments={props.payments ?? []} />}
      {tab === "anamnese" && <AnamneseSection patientId={props.patientId} doctorId={props.doctorId} initial={props.anamnese} />}
      {tab === "antropometria" && <AntropometriaSection patientId={props.patientId} doctorId={props.doctorId} initialComps={props.bodyComps} />}
      {tab === "energy" && <EnergySection patientId={props.patientId} doctorId={props.doctorId} patientAge={props.patientInfo.age} initialWeight={props.patientInfo.weight} initialCalcs={props.energyCalcs} />}
      {tab === "consultations" && <ConsultationsSection patientId={props.patientId} doctorId={props.doctorId} initial={props.consultations} />}
      {tab === "medical" && <MedicalRecordSection patientId={props.patientId} encounters={props.medicalRecord?.encounters ?? []} documents={props.medicalRecord?.documents ?? []} audit={props.medicalRecord?.audit ?? []} />}
      {tab === "guidelines" && <GuidelinesSection patientId={props.patientId} doctorId={props.doctorId} initial={props.guidelines} />}
      {tab === "supplements" && <SupplementsSection patientId={props.patientId} doctorId={props.doctorId} initial={props.supplements} />}
      {tab === "photos" && <PhotosSection patientId={props.patientId} initial={props.photos} />}
    </div>
  );
}
