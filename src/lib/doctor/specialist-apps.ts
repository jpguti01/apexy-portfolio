import {
  Activity,
  Utensils,
  Brain,
  CalendarPlus,
  Dumbbell,
  FilePlus2,
  HeartPulse,
  Stethoscope,
  Users,
  type LucideIcon,
} from "lucide-react";
import { ApexClinicoIcon } from "@/components/icons/apex-clinico-icon";

export const SPECIALTIES = [
  { value: "nutricionista", label: "Nutricionista", regLabel: "CRN" },
  { value: "personal_trainer", label: "Personal Trainer", regLabel: "CREF" },
  { value: "medico", label: "Médico(a)", regLabel: "CRM" },
  { value: "psicologo", label: "Psicólogo(a)", regLabel: "CRP" },
  { value: "fisioterapeuta", label: "Fisioterapeuta", regLabel: "CREFITO" },
] as const;

export type SpecialtyValue = (typeof SPECIALTIES)[number]["value"];
export type SpecialistAppKind = SpecialtyValue | "general";

export type SpecialistMobileNavItem = {
  href: string;
  label: string;
};

export type SpecialistQuickAction = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/**
 * Marketplace Fase 2 — Loja de Agentes.
 * Lista os `kind`s do registry `agent_templates` recomendados/disponíveis
 * pra cada especialidade. Validação cruzada: cada entrada precisa existir
 * em `agent_templates.kind`. Tier free vê só os 2 primeiros marcados
 * como `is_premium=false`.
 */
export type SpecialistAppConfig = {
  kind: SpecialistAppKind;
  appLabel: string;
  shortLabel: string;
  roleLabel: string;
  moduleLabel: string;
  accent: string;
  icon: LucideIcon;
  mobileNav: readonly SpecialistMobileNavItem[];
  quickActions: readonly SpecialistQuickAction[];
  /** Kinds de `agent_templates` recomendados por padrão. Vazio = sem agentes ainda. */
  defaultAgents?: readonly string[];
};

const BASE_MOBILE_NAV = [
  { href: "/dashboard", label: "Início" },
  { href: "/pacientes", label: "Pacientes" },
  { href: "/agenda", label: "Agenda" },
  { href: "/prescricoes", label: "Planos" },
  { href: "/apex", label: "Apex" },
] as const;

const BASE_QUICK_ACTIONS = [
  { href: "/agenda", label: "Horário", icon: CalendarPlus },
  { href: "/prescricoes", label: "Plano", icon: FilePlus2 },
  { href: "/apex", label: "Apex", icon: ApexClinicoIcon },
] as const;

export const SPECIALIST_APP_CONFIGS: Record<SpecialistAppKind, SpecialistAppConfig> = {
  general: {
    kind: "general",
    appLabel: "Area do Especialista",
    shortLabel: "Especialista",
    roleLabel: "Apexy · Especialista",
    moduleLabel: "Atendimento, agenda e planos",
    accent: "#d4f56a",
    icon: Stethoscope,
    mobileNav: BASE_MOBILE_NAV,
    quickActions: BASE_QUICK_ACTIONS,
  },
  nutricionista: {
    kind: "nutricionista",
    appLabel: "Nutrição Clínica",
    shortLabel: "Nutri",
    roleLabel: "Apexy · Nutricionista",
    moduleLabel: "Dietas, alimentos e composição corporal",
    accent: "#d4f56a",
    icon: Utensils,
    mobileNav: [
      { href: "/dashboard", label: "Início" },
      { href: "/pacientes", label: "Pacientes" },
      { href: "/prescricoes", label: "Dietas" },
      { href: "/alimentos", label: "Alimentos" },
      { href: "/apex", label: "Apex" },
    ],
    quickActions: [
      { href: "/alimentos", label: "Alimentos", icon: Utensils },
      { href: "/prescricoes", label: "Dieta", icon: FilePlus2 },
      { href: "/agenda", label: "Agenda", icon: CalendarPlus },
      { href: "/apex", label: "Apex", icon: ApexClinicoIcon },
    ],
    defaultAgents: [
      "resumo_manha",      // free
      "lembrete_retorno",  // free
      "cobranca_educada",  // premium
      "reengajamento",     // premium
      "rascunho_plano",    // premium
      "analise_adesao",    // premium
    ],
  },
  personal_trainer: {
    kind: "personal_trainer",
    appLabel: "Treinamento & Performance",
    shortLabel: "Treino",
    roleLabel: "Apexy · Personal",
    moduleLabel: "Treinos, exercícios e performance",
    accent: "#A855F7",
    icon: Dumbbell,
    mobileNav: [
      { href: "/dashboard", label: "Início" },
      { href: "/pacientes", label: "Alunos" },
      { href: "/exercicios", label: "Exercícios" },
      { href: "/prescricoes", label: "Treinos" },
      { href: "/apex", label: "Apex" },
    ],
    quickActions: [
      { href: "/exercicios", label: "Exercícios", icon: Dumbbell },
      { href: "/prescricoes?tab=treino", label: "Treino", icon: Dumbbell },
      { href: "/agenda", label: "Agenda", icon: CalendarPlus },
      { href: "/apex", label: "Apex", icon: ApexClinicoIcon },
    ],
  },
  medico: {
    kind: "medico",
    appLabel: "Cuidado Médico",
    shortLabel: "Médico",
    roleLabel: "Apexy · Médico",
    moduleLabel: "Prontuário, exames e condutas",
    accent: "#9cc84a",
    icon: HeartPulse,
    mobileNav: [
      { href: "/dashboard", label: "Início" },
      { href: "/pacientes", label: "Pacientes" },
      { href: "/medico", label: "Médico" },
      { href: "/agenda", label: "Agenda" },
      { href: "/apex", label: "Apex" },
    ],
    quickActions: [
      { href: "/medico", label: "Área médica", icon: Stethoscope },
      { href: "/pacientes", label: "Prontuário", icon: HeartPulse },
      { href: "/exercicios", label: "Exercícios", icon: Dumbbell },
      { href: "/agenda", label: "Agenda", icon: CalendarPlus },
      { href: "/prescricoes", label: "Conduta", icon: FilePlus2 },
      { href: "/apex", label: "Apex", icon: ApexClinicoIcon },
    ],
  },
  psicologo: {
    kind: "psicologo",
    appLabel: "Psicologia & Comportamento",
    shortLabel: "Psico",
    roleLabel: "Apexy · Psicólogo",
    moduleLabel: "Sessões, evolução e adesão",
    accent: "#B57CF5",
    icon: Brain,
    mobileNav: [
      { href: "/dashboard", label: "Início" },
      { href: "/pacientes", label: "Pacientes" },
      { href: "/agenda", label: "Sessões" },
      { href: "/apex", label: "Apex" },
    ],
    quickActions: [
      { href: "/agenda", label: "Sessão", icon: CalendarPlus },
      { href: "/pacientes", label: "Pacientes", icon: Users },
      { href: "/apex", label: "Apex", icon: ApexClinicoIcon },
    ],
  },
  fisioterapeuta: {
    kind: "fisioterapeuta",
    appLabel: "Fisioterapia & Movimento",
    shortLabel: "Fisio",
    roleLabel: "Apexy · Fisioterapeuta",
    moduleLabel: "Mobilidade, reabilitação e evolução funcional",
    accent: "#D4F56A",
    icon: Activity,
    mobileNav: [
      { href: "/dashboard", label: "Início" },
      { href: "/pacientes", label: "Pacientes" },
      { href: "/exercicios", label: "Exercícios" },
      { href: "/prescricoes", label: "Condutas" },
      { href: "/apex", label: "Apex" },
    ],
    quickActions: [
      { href: "/exercicios", label: "Exercícios", icon: Activity },
      { href: "/prescricoes?tab=treino", label: "Conduta", icon: Activity },
      { href: "/pacientes", label: "Pacientes", icon: Users },
      { href: "/apex", label: "Apex", icon: ApexClinicoIcon },
    ],
  },
};

export type SpecialtyDefinition = (typeof SPECIALTIES)[number];

export function isKnownSpecialty(value: string | null | undefined): value is SpecialtyValue {
  return typeof value === "string" && SPECIALTIES.some((specialty) => specialty.value === value);
}

export function normalizeSpecialty(value: string | null | undefined): SpecialistAppKind {
  return isKnownSpecialty(value) ? value : "general";
}

export function getSpecialtyDefinition(value: string | null | undefined): SpecialtyDefinition | null {
  if (!isKnownSpecialty(value)) return null;
  return SPECIALTIES.find((specialty) => specialty.value === value) ?? null;
}

export function getSpecialistAppConfig(value: string | null | undefined): SpecialistAppConfig {
  return SPECIALIST_APP_CONFIGS[normalizeSpecialty(value)];
}

export function getSpecialtyLabel(value: string | null | undefined): string {
  return getSpecialistAppConfig(value).shortLabel;
}
