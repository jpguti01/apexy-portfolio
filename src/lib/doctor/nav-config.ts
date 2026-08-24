import {
  LayoutDashboard,
  Users,
  Calendar,
  FileText,
  Utensils,
  Dumbbell,
  TrendingUp,
  CreditCard,
  Activity,
  Clapperboard,
  Coins,
  Store,
  Stethoscope,
  Bot,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { ApexClinicoIcon } from "@/components/icons/apex-clinico-icon";
import { getAllowedPrescriptionTabs } from "./prescription-access";
import { normalizeSpecialty } from "./specialist-apps";

export type NavGroup = "operacao" | "clinico" | "crescimento";

/**
 * Optional badge to highlight nav items. Visual cue from Design 2.0 prototype:
 * - "ia"     — feature uses AI (lime soft)
 * - "novo"   — newly launched feature (lime solid)
 * - "live"   — real-time / streaming feature (red dot pulse)
 * - "beta"   — in active development (purple soft)
 */
export type NavBadge = "ia" | "novo" | "live" | "beta";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  group: NavGroup;
  shortcut?: string;
  description?: string;
  tourKey?: string;
  badge?: NavBadge;
};

export const NAV_GROUP_LABELS: Record<NavGroup, string> = {
  operacao: "Operação",
  clinico: "Clínico",
  crescimento: "Crescimento",
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/medico",      label: "Area medica",   icon: Stethoscope,     group: "clinico",  shortcut: "g h", description: "Consulta assistida, seguranca e plano de cuidado", tourKey: "medico", badge: "novo" },
  { href: "/dashboard",   label: "Dashboard",     icon: LayoutDashboard, group: "operacao", shortcut: "g d", description: "Visão geral da clínica e planejador", tourKey: "dashboard" },
  { href: "/pacientes",   label: "Pacientes",     icon: Users,           group: "operacao", shortcut: "g p", description: "Base de pacientes e prontuários", tourKey: "pacientes" },
  { href: "/agenda",      label: "Agenda",        icon: Calendar,        group: "operacao", shortcut: "g a", description: "Horários, consultas e bloqueios", tourKey: "agenda" },
  { href: "/prescricoes", label: "Prescrições",   icon: FileText,        group: "clinico",  shortcut: "g r", description: "Planos nutricionais e de treino", tourKey: "prescricoes" },
  { href: "/alimentos",   label: "Alimentos",     icon: Utensils,        group: "clinico",  shortcut: "g f", description: "Biblioteca de alimentos (TACO + catálogo de marcas Pro)", tourKey: "alimentos" },
  { href: "/exercicios",  label: "Exercícios",    icon: Dumbbell,        group: "clinico",  shortcut: "g e", description: "Biblioteca de exercícios (catálogo público + privado)", tourKey: "exercicios" },
  { href: "/apex",        label: "Apex",          icon: ApexClinicoIcon, group: "clinico",  shortcut: "g c", description: "Assistente de IA com revisão humana", tourKey: "clinico", badge: "ia" },
  { href: "/pulse",       label: "Pulse Live",    icon: Activity,        group: "clinico",  shortcut: "g l", description: "Stream biométrico ao vivo dos seus pacientes (beta)", tourKey: "pulse", badge: "live" },
  { href: "/apex-os",     label: "Apex OS",       icon: Sparkles,        group: "clinico",  shortcut: "g o", description: "Vision, Squad, Whisper e Genome em uma central operacional", tourKey: "apex-os", badge: "novo" },
  { href: "/ganhos",            label: "Ganhos",        icon: TrendingUp,      group: "crescimento", shortcut: "g g", description: "Receita, comissão e extrato detalhado", tourKey: "ganhos" },
  { href: "/preferencias/plano", label: "Plano",         icon: CreditCard,      group: "crescimento", shortcut: "g s", description: "Sua assinatura — Free, Pro ou Master", tourKey: "plano" },
  { href: "/recompensas", label: "Recompensas",   icon: Coins,           group: "crescimento", shortcut: "g w", description: "Apex Rewards — pontos, níveis e indicações", tourKey: "rewards" },
  { href: "/marketplace", label: "Marketplace", icon: Store, group: "crescimento", shortcut: "g m", description: "Sua vitrine, conteúdo e analytics", tourKey: "marketplace" },
  { href: "/loja-agentes", label: "Loja de Agentes", icon: Bot, group: "crescimento", description: "Agentes proativos que automatizam tarefas recorrentes", tourKey: "loja-agentes", badge: "novo" },
  { href: "/studio",            label: "Apex Studio",   icon: Clapperboard,    group: "crescimento", shortcut: "g t", description: "Grave 30s e a IA gera 5 reels prontos pra publicar (beta)", tourKey: "studio", badge: "beta" },
];

export function getNavItemByPath(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((n) => pathname === n.href || pathname.startsWith(n.href + "/"));
}

/**
 * Filtra NAV_ITEMS removendo páginas que não fazem sentido pra especialidade:
 *  - /alimentos: só pra quem tem aba nutrition (nutricionista, médico, general)
 *  - /exercicios: só pra quem tem aba workout (personal, médico, fisio, general)
 *  - /prescricoes: removido pra quem não tem nenhuma aba (psicólogo)
 *
 * Espelha o gate de prescription-access.ts pras páginas correlatas, mantendo
 * single source of truth.
 */
export function getNavItemsForSpecialty(specialty: string | null | undefined): NavItem[] {
  const allowed = getAllowedPrescriptionTabs(specialty);
  const hasNutrition = allowed.includes("nutrition");
  const hasWorkout = allowed.includes("workout");
  const hasAnyPrescription = allowed.length > 0;
  const appKind = normalizeSpecialty(specialty);
  const hasMedicalWorkspace = appKind === "medico";
  // Loja de Agentes: catálogo só existe pra nutricionista (Fase 2 MVP).
  const hasAgentsCatalog = specialty === "nutricionista";

  return NAV_ITEMS.filter((item) => {
    if (item.href === "/alimentos") return hasNutrition;
    if (item.href === "/exercicios") return hasWorkout;
    if (item.href === "/medico") return hasMedicalWorkspace;
    if (item.href === "/prescricoes") return hasAnyPrescription;
    if (item.href === "/loja-agentes") return hasAgentsCatalog;
    return true;
  });
}
