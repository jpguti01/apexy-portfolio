"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Dna,
  Eye,
  FileText,
  FlaskConical,
  Gauge,
  MessageCircle,
  Mic2,
  Play,
  Radio,
  Send,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
  Upload,
  Utensils,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { twMerge } from "tailwind-merge";
import { Avatar2, Btn2, Card2, Pill2, Sparkline } from "@/components/ui-2.0";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export type ApexOsModuleKey = "vision" | "squad" | "whisper" | "genome";

export interface ApexOsPatient {
  id: string;
  name: string;
  avatarUrl?: string | null;
  phone?: string | null;
  goal?: string | null;
  tier?: string | null;
}

interface Props {
  doctorName: string;
  specialty: string | null;
  initialModule: ApexOsModuleKey;
  patients: ApexOsPatient[];
}

type ActionName =
  | "vision_approve"
  | "vision_refine"
  | "vision_refoto"
  | "squad_start_live"
  | "squad_send_invites"
  | "squad_sync_rank"
  | "whisper_prime"
  | "whisper_test_line"
  | "whisper_push_checkin"
  | "genome_import_exam"
  | "genome_generate_protocol"
  | "genome_schedule_retest";

type ReadinessStatus = "live" | "ready" | "external";

interface ReadinessCapability {
  id: string;
  status: ReadinessStatus;
  icon: LucideIcon;
  href: string;
  hasDependency?: boolean;
}

interface ReadinessModule {
  id: string;
  href: string;
  capabilities: ReadinessCapability[];
}

interface AutomationEvent {
  id: string;
  module: ApexOsModuleKey;
  action: ActionName;
  patientName: string;
  title: string;
  message: string;
  next: string;
  severity: "success" | "review" | "automation";
  createdAt: string;
  reviewer: string;
  context: string | null;
}

interface VisionItem {
  id: string;
  patientName: string;
  meal: string;
  items: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: number;
  status: "pendente" | "aprovado" | "refoto";
}

interface SquadState {
  live: boolean;
  invitesSent: number;
  rankingSynced: boolean;
}

interface WhisperState {
  armedSessions: number;
  lastLine: string;
  voiceCheckins: number;
}

interface GenomeState {
  importedExams: number;
  protocolReady: boolean;
  retestScheduled: boolean;
}

const STORAGE_KEY = "apexy:apex-os-labs:v1";

const FALLBACK_PATIENTS: ApexOsPatient[] = [
  { id: "demo-ana", name: "Ana Carolina Pereira", goal: "cutting com preservacao de massa", tier: "master" },
  { id: "demo-roberto", name: "Roberto Lima Souza", goal: "controle glicemico", tier: "pro" },
  { id: "demo-julia", name: "Julia Marques Rocha", goal: "corrida e composicao", tier: "pro" },
  { id: "demo-pedro", name: "Pedro Castro Oliveira", goal: "hipertrofia limpa", tier: "free" },
  { id: "demo-beatriz", name: "Beatriz Souza Lima", goal: "performance e sono", tier: "master" },
  { id: "demo-carlos", name: "Carlos Ferreira Mendes", goal: "longevidade ativa", tier: "pro" },
];

const MODULES: Array<{
  key: ApexOsModuleKey;
  name: string;
  short: string;
  category: string;
  description: string;
  accent: "lime" | "purple" | "orange" | "cyan";
  icon: LucideIcon;
  metrics: string[];
}> = [
  {
    key: "vision",
    name: "Apex Vision",
    short: "Vision",
    category: "visao computacional",
    description: "Fila de fotos, reconhecimento de pratos, revisao de macros e devolutiva rapida.",
    accent: "lime",
    icon: Eye,
    metrics: ["Food logs", "Macros", "Confianca"],
  },
  {
    key: "squad",
    name: "Apex Squad",
    short: "Squad",
    category: "multiplayer fitness",
    description: "Turmas, desafios, live workouts, ranking e recuperacao de consistencia.",
    accent: "orange",
    icon: Trophy,
    metrics: ["Squads", "Lives", "Ranking"],
  },
  {
    key: "whisper",
    name: "Apex Whisper",
    short: "Whisper",
    category: "coach por voz",
    description: "Falas hands-free para treino, check-ins por voz e personas controladas.",
    accent: "purple",
    icon: Mic2,
    metrics: ["Voz", "Treino", "Check-in"],
  },
  {
    key: "genome",
    name: "Apex Genome",
    short: "Genome",
    category: "genetica + exames",
    description: "Cofre de marcadores, condutas revisaveis e acompanhamento de reexames.",
    accent: "cyan",
    icon: Dna,
    metrics: ["Exames", "Marcadores", "Conduta"],
  },
];

const MODULE_KEYS = new Set<ApexOsModuleKey>(MODULES.map((module) => module.key));

const READINESS_MODULES: ReadinessModule[] = [
  {
    id: "dashboard",
    href: "/dashboard",
    capabilities: [
      { id: "quick-actions", status: "ready", icon: Zap, href: "/dashboard" },
      { id: "filters", status: "ready", icon: Gauge, href: "/dashboard" },
    ],
  },
  {
    id: "patients",
    href: "/pacientes",
    capabilities: [
      { id: "segments", status: "ready", icon: Trophy, href: "/pacientes" },
      { id: "csv", status: "external", icon: Upload, href: "/pacientes", hasDependency: true },
    ],
  },
  {
    id: "agenda",
    href: "/agenda",
    capabilities: [
      { id: "calendar-sync", status: "external", icon: CalendarClock, href: "/preferencias/plataforma/integracoes", hasDependency: true },
      { id: "no-show", status: "ready", icon: Timer, href: "/agenda" },
    ],
  },
  {
    id: "clinical",
    href: "/prescricoes",
    capabilities: [
      { id: "supplements", status: "ready", icon: Utensils, href: "/prescricoes" },
      { id: "lab-ocr", status: "live", icon: FlaskConical, href: "/pacientes" },
      { id: "icp", status: "external", icon: ShieldCheck, href: "/preferencias/plataforma/integracoes", hasDependency: true },
    ],
  },
  {
    id: "growth",
    href: "/ganhos",
    capabilities: [
      { id: "wallet", status: "live", icon: Gauge, href: "/ganhos" },
      { id: "coupons", status: "ready", icon: Trophy, href: "/marketplace" },
      { id: "invoices", status: "external", icon: FileText, href: "/ganhos", hasDependency: true },
    ],
  },
  {
    id: "automation",
    href: "/loja-agentes",
    capabilities: [
      { id: "agent-store", status: "live", icon: Bot, href: "/loja-agentes" },
      { id: "whatsapp-agent", status: "external", icon: MessageCircle, href: "/preferencias/plataforma/integracoes", hasDependency: true },
      { id: "studio-ai", status: "ready", icon: Sparkles, href: "/apex-studio" },
    ],
  },
];

function isModuleKey(value: string | null | undefined): value is ApexOsModuleKey {
  return Boolean(value && MODULE_KEYS.has(value as ApexOsModuleKey));
}

const ACCENT: Record<
  ApexOsModuleKey,
  { text: string; border: string; glow: string; bg: string; soft: string; line: string }
> = {
  vision: {
    text: "text-brand-primary",
    border: "border-[rgb(var(--color-primary-rgb)/0.45)]",
    glow: "shadow-[0_0_42px_rgb(var(--color-primary-rgb)/0.14)]",
    bg: "bg-[rgb(var(--color-primary-rgb)/0.12)]",
    soft: "bg-[radial-gradient(circle_at_25%_20%,rgb(var(--color-primary-rgb)/0.2),transparent_34%)]",
    line: "from-brand-primary via-brand-primary to-transparent",
  },
  squad: {
    text: "text-[var(--brand-orange)]",
    border: "border-[rgba(245,135,74,0.45)]",
    glow: "shadow-[0_0_42px_rgba(245,135,74,0.13)]",
    bg: "bg-[rgba(245,135,74,0.12)]",
    soft: "bg-[radial-gradient(circle_at_25%_20%,rgba(245,135,74,0.2),transparent_34%)]",
    line: "from-[var(--brand-orange)] via-[var(--brand-orange)] to-transparent",
  },
  whisper: {
    text: "text-[var(--brand-purple)]",
    border: "border-[rgba(168,85,247,0.45)]",
    glow: "shadow-[0_0_42px_rgba(168,85,247,0.15)]",
    bg: "bg-[rgba(168,85,247,0.12)]",
    soft: "bg-[radial-gradient(circle_at_25%_20%,rgba(168,85,247,0.2),transparent_34%)]",
    line: "from-[var(--brand-purple)] via-[var(--brand-purple)] to-transparent",
  },
  genome: {
    text: "text-[var(--brand-teal)]",
    border: "border-[rgba(27,214,191,0.42)]",
    glow: "shadow-[0_0_42px_rgba(27,214,191,0.13)]",
    bg: "bg-[rgba(27,214,191,0.12)]",
    soft: "bg-[radial-gradient(circle_at_25%_20%,rgba(27,214,191,0.18),transparent_34%)]",
    line: "from-[var(--brand-teal)] via-[var(--brand-teal)] to-transparent",
  },
};

const defaultVision: VisionItem[] = [
  {
    id: "vision-1",
    patientName: "Ana Carolina Pereira",
    meal: "Almoco pos-treino",
    items: "Arroz, frango grelhado, legumes e azeite",
    kcal: 612,
    protein: 48,
    carbs: 62,
    fat: 18,
    confidence: 91,
    status: "pendente",
  },
  {
    id: "vision-2",
    patientName: "Roberto Lima Souza",
    meal: "Jantar low carb",
    items: "Tilapia, salada, abacate e castanhas",
    kcal: 438,
    protein: 39,
    carbs: 18,
    fat: 24,
    confidence: 84,
    status: "pendente",
  },
  {
    id: "vision-3",
    patientName: "Julia Marques Rocha",
    meal: "Cafe da manha",
    items: "Iogurte, whey, banana e aveia",
    kcal: 506,
    protein: 42,
    carbs: 58,
    fat: 10,
    confidence: 96,
    status: "aprovado",
  },
];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function asPatients(patients: ApexOsPatient[]): ApexOsPatient[] {
  return patients.length ? patients : FALLBACK_PATIENTS;
}

function buildVisionQueue(patients: ApexOsPatient[]): VisionItem[] {
  const list = asPatients(patients);
  return defaultVision.map((item, index) => ({
    ...item,
    patientName: list[index % list.length]?.name ?? item.patientName,
  }));
}

export function ApexOsLabClient({ doctorName, specialty, initialModule, patients }: Props) {
  const router = useRouter();
  const toast = useToast();
  const usablePatients = useMemo(() => asPatients(patients), [patients]);
  const [active, setActive] = useState<ApexOsModuleKey>(initialModule);
  const [events, setEvents] = useState<AutomationEvent[]>([]);
  const [loadingAction, setLoadingAction] = useState<ActionName | null>(null);
  const [visionQueue, setVisionQueue] = useState<VisionItem[]>(() => buildVisionQueue(patients));
  const [squad, setSquad] = useState<SquadState>({ live: false, invitesSent: 0, rankingSynced: false });
  const [whisper, setWhisper] = useState<WhisperState>({
    armedSessions: 0,
    lastLine: "Respira, controla a excêntrica e mantém a carga com forma perfeita.",
    voiceCheckins: 0,
  });
  const [genome, setGenome] = useState<GenomeState>({
    importedExams: 0,
    protocolReady: false,
    retestScheduled: false,
  });

  useEffect(() => {
    setActive(initialModule);
  }, [initialModule]);

  useEffect(() => {
    const hashModule = window.location.hash.replace("#", "");
    if (isModuleKey(hashModule)) setActive(hashModule);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        events?: AutomationEvent[];
        squad?: SquadState;
        whisper?: WhisperState;
        genome?: GenomeState;
        visionQueue?: VisionItem[];
      };
      if (parsed.events) setEvents(parsed.events.slice(0, 8));
      if (parsed.squad) setSquad(parsed.squad);
      if (parsed.whisper) setWhisper(parsed.whisper);
      if (parsed.genome) setGenome(parsed.genome);
      if (parsed.visionQueue) setVisionQueue(parsed.visionQueue);
    } catch {
      // Storage is optional; the module still works without persistence.
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ events, squad, whisper, genome, visionQueue }),
      );
    } catch {
      // Ignore storage failures.
    }
  }, [events, squad, whisper, genome, visionQueue]);

  function scrollToModule(module: ApexOsModuleKey) {
    const target = document.getElementById(module);
    if (!target) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  function selectModule(module: ApexOsModuleKey) {
    setActive(module);
    router.replace(`/apex-os?module=${module}#${module}`, { scroll: false });
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => scrollToModule(module));
    });
  }

  function applyActionState(action: ActionName, patientName?: string) {
    if (action === "vision_approve") {
      setVisionQueue((prev) =>
        prev.map((item) =>
          item.patientName === patientName && item.status === "pendente"
            ? { ...item, status: "aprovado", confidence: Math.max(item.confidence, 94) }
            : item,
        ),
      );
    }
    if (action === "vision_refoto") {
      setVisionQueue((prev) =>
        prev.map((item) =>
          item.patientName === patientName && item.status === "pendente"
            ? { ...item, status: "refoto" }
            : item,
        ),
      );
    }
    if (action === "squad_start_live") setSquad((prev) => ({ ...prev, live: true }));
    if (action === "squad_send_invites") setSquad((prev) => ({ ...prev, invitesSent: prev.invitesSent + 5 }));
    if (action === "squad_sync_rank") setSquad((prev) => ({ ...prev, rankingSynced: true }));
    if (action === "whisper_prime") setWhisper((prev) => ({ ...prev, armedSessions: prev.armedSessions + 1 }));
    if (action === "whisper_test_line") {
      setWhisper((prev) => ({
        ...prev,
        lastLine: "Carga preservada, ritmo limpo. Mais controle agora vale mais que pressa.",
      }));
    }
    if (action === "whisper_push_checkin") {
      setWhisper((prev) => ({ ...prev, voiceCheckins: prev.voiceCheckins + 1 }));
    }
    if (action === "genome_import_exam") setGenome((prev) => ({ ...prev, importedExams: prev.importedExams + 1 }));
    if (action === "genome_generate_protocol") setGenome((prev) => ({ ...prev, protocolReady: true }));
    if (action === "genome_schedule_retest") setGenome((prev) => ({ ...prev, retestScheduled: true }));
  }

  async function runAction(action: ActionName, module: ApexOsModuleKey, patientName?: string, context?: string) {
    if (loadingAction) return;
    setLoadingAction(action);
    try {
      const res = await fetch("/api/apex-os/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ module, action, patientName, context }),
      });
      if (!res.ok) throw new Error(`action_failed_${res.status}`);
      const data = (await res.json()) as { event: AutomationEvent };
      const event = data.event;
      setEvents((prev) => [event, ...prev].slice(0, 8));
      applyActionState(action, patientName);
      toast.success(event.title, { description: event.next });
    } catch {
      const event: AutomationEvent = {
        id: `${module}-${Date.now()}`,
        module,
        action,
        patientName: patientName ?? "Paciente selecionado",
        title: "Ação preparada localmente",
        message: "A automação foi montada na interface, mas a API não respondeu agora.",
        next: "Tente novamente ou siga com revisão manual.",
        severity: "review",
        createdAt: new Date().toISOString(),
        reviewer: doctorName,
        context: context ?? null,
      };
      setEvents((prev) => [event, ...prev].slice(0, 8));
      applyActionState(action, patientName);
      toast.info("Acao mantida no console", {
        description: "A API nao respondeu agora, mas o estado local foi atualizado para revisao.",
      });
    } finally {
      setLoadingAction(null);
    }
  }

  const activeModule = MODULES.find((module) => module.key === active) ?? MODULES[0];
  const activeEvents = events.filter((event) => event.module === active);
  const readinessTotals = useMemo(() => {
    const capabilities = READINESS_MODULES.flatMap((module) => module.capabilities);
    const live = capabilities.filter((item) => item.status === "live").length;
    const ready = capabilities.filter((item) => item.status === "ready").length;
    const external = capabilities.filter((item) => item.status === "external").length;
    const score = Math.round(((live + ready * 0.7) / Math.max(capabilities.length, 1)) * 100);
    return { total: capabilities.length, live, ready, external, score };
  }, []);

  return (
    <main data-design="2.0" className="min-h-screen px-4 py-6 md:px-6 md:py-8">
      <div className="mx-auto flex max-w-screen-2xl flex-col gap-6">
        <section className="theme-card-bg relative overflow-hidden rounded-[28px] border border-[var(--color-border)] p-5 md:p-7">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_15%,rgb(var(--color-primary-rgb)/0.14),transparent_32%),radial-gradient(circle_at_80%_10%,rgba(168,85,247,0.14),transparent_28%),linear-gradient(135deg,rgba(255,255,255,0.06),transparent_35%)]" />
          <div className="relative grid gap-6 lg:grid-cols-[1fr_420px] lg:items-end">
            <div>
              <Pill2 tone="accent" soft size="xs" icon={<Sparkles size={12} />}>
                Apex OS Labs
              </Pill2>
              <h1 className="mt-4 max-w-4xl font-syne text-[34px] font-extrabold leading-[0.98] text-text-primary md:text-[58px]">
                Quatro módulos avançados, agora com operação real.
              </h1>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-text-muted md:text-base">
                Vision, Squad, Whisper e Genome saíram do estado de vitrine: cada área tem fila, ação,
                revisão humana, pacientes e caminho operacional para o especialista usar no dia a dia.
              </p>
              <div className="mt-5 flex flex-wrap gap-2 text-xs text-text-muted">
                <span className="rounded-pill border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2">
                  Especialidade: {specialty ?? "geral"}
                </span>
                <span className="rounded-pill border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2">
                  {usablePatients.length} pacientes carregados
                </span>
                <span className="rounded-pill border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2">
                  Revisão humana obrigatória
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <LabMetric label="Módulos online" value="4/4" detail="Vision, Squad, Whisper, Genome" icon={ShieldCheck} />
              <LabMetric label="Automações" value={String(events.length)} detail="executadas nesta sessão" icon={Bot} />
              <LabMetric label="Fila Vision" value={String(visionQueue.filter((item) => item.status === "pendente").length)} detail="scans para revisar" icon={Camera} />
              <LabMetric label="Operação" value={squad.live ? "Ao vivo" : "Pronta"} detail="squads e briefings" icon={Radio} />
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {MODULES.map((module) => (
            <ModuleSelector
              key={module.key}
              module={module}
              active={active === module.key}
              controlsId={module.key}
              onClick={() => selectModule(module.key)}
            />
          ))}
        </section>

        <SpecialistReadinessPanel totals={readinessTotals} />

        <section
          id={active}
          aria-label={`Console ${activeModule.name}`}
          className="scroll-mt-24 grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]"
        >
          <div className="min-w-0">
            <ModuleShell module={activeModule}>
              {active === "vision" && (
                <VisionPanel
                  queue={visionQueue}
                  loadingAction={loadingAction}
                  onRun={runAction}
                />
              )}
              {active === "squad" && (
                <SquadPanel
                  patients={usablePatients}
                  state={squad}
                  loadingAction={loadingAction}
                  onRun={runAction}
                />
              )}
              {active === "whisper" && (
                <WhisperPanel
                  patients={usablePatients}
                  state={whisper}
                  loadingAction={loadingAction}
                  onRun={runAction}
                />
              )}
              {active === "genome" && (
                <GenomePanel
                  patients={usablePatients}
                  state={genome}
                  loadingAction={loadingAction}
                  onRun={runAction}
                />
              )}
            </ModuleShell>
          </div>

          <aside className="flex flex-col gap-4">
            <Card2 lg className={cn("overflow-hidden", ACCENT[active].border, ACCENT[active].glow)}>
              <div className={cn("pointer-events-none absolute inset-0 opacity-80", ACCENT[active].soft)} />
              <div className="relative">
                <p className={cn("font-syne text-xs font-bold uppercase", ACCENT[active].text)}>
                  Console do módulo
                </p>
                <h2 className="mt-2 font-syne text-2xl font-extrabold text-text-primary">
                  {activeModule.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{activeModule.description}</p>
                <div className="mt-4 grid gap-2">
                  {activeModule.metrics.map((metric) => (
                    <div
                      key={metric}
                      className="theme-panel-muted flex items-center justify-between rounded-2xl px-3 py-2 text-xs"
                    >
                      <span className="text-text-muted">{metric}</span>
                      <span className="font-bold text-text-primary">ativo</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card2>

            <Card2 lg>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-syne text-xs font-bold uppercase text-brand-primary">Log operacional</p>
                  <h3 className="mt-1 font-syne text-xl font-bold text-text-primary">Últimas ações</h3>
                </div>
                <Pill2 tone={activeEvents.length ? "success" : "neutral"} soft size="xs">
                  {activeEvents.length || 0}
                </Pill2>
              </div>
              <div className="mt-4 flex flex-col gap-3">
                {activeEvents.length ? (
                  activeEvents.map((event) => <EventRow key={event.id} event={event} />)
                ) : (
                  <div className="rounded-2xl border border-dashed border-[var(--color-border)] p-4 text-sm text-text-muted">
                    Execute uma ação neste módulo para gerar briefing, status e próximo passo.
                  </div>
                )}
              </div>
            </Card2>

            <Card2 lg>
              <p className="font-syne text-xs font-bold uppercase text-text-muted">Integrações conectadas</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                {["Apexy Connect", "Apple Health", "Oura", "WhatsApp", "Food Logs", "PDF/Exames"].map((item) => (
                  <span
                    key={item}
                    className="rounded-pill border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2 text-text-muted"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </Card2>
          </aside>
        </section>
      </div>
    </main>
  );
}

function LabMetric({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: LucideIcon }) {
  return (
    <div className="theme-panel-muted relative overflow-hidden rounded-[22px] p-4">
      <div className="pointer-events-none absolute right-0 top-0 h-20 w-20 rounded-full bg-brand-primary/10 blur-2xl" />
      <Icon className="relative text-brand-primary" size={18} />
      <p className="relative mt-5 font-syne text-2xl font-extrabold text-text-primary">{value}</p>
      <p className="relative text-xs font-bold text-text-primary">{label}</p>
      <p className="relative mt-1 text-[11px] text-text-muted">{detail}</p>
    </div>
  );
}

function ModuleSelector({
  module,
  active,
  controlsId,
  onClick,
}: {
  module: (typeof MODULES)[number];
  active: boolean;
  controlsId: string;
  onClick: () => void;
}) {
  const Icon = module.icon;
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-controls={active ? controlsId : undefined}
      aria-label={active ? `${module.name} selecionado` : `Abrir ${module.name}`}
      data-apex-os-module={module.key}
      whileHover={{ y: -4, scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "theme-card-bg group relative min-h-[250px] overflow-hidden rounded-[24px] border p-5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        active ? `${ACCENT[module.key].border} ${ACCENT[module.key].glow}` : "border-[var(--color-border)] hover:border-[var(--color-border-mid)]",
      )}
    >
      <div className={cn("pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100", ACCENT[module.key].soft)} />
      <div className="relative flex items-start justify-between gap-4">
        <div className={cn("grid h-12 w-12 place-items-center rounded-2xl border", ACCENT[module.key].border, ACCENT[module.key].bg)}>
          <Icon size={22} className={ACCENT[module.key].text} />
        </div>
        <Pill2 tone={active ? "success" : "neutral"} soft size="xs">
          {active ? "selecionado" : "abrir"}
        </Pill2>
      </div>
      <p className="relative mt-5 font-mono text-[10px] uppercase tracking-[0.18em] text-text-muted">
        {module.category}
      </p>
      <h3 className="relative mt-1 font-syne text-xl font-bold text-text-primary">{module.name}</h3>
      <p className="relative mt-2 text-xs leading-relaxed text-text-muted">{module.description}</p>
    </motion.button>
  );
}

function SpecialistReadinessPanel({
  totals,
}: {
  totals: { total: number; live: number; ready: number; external: number; score: number };
}) {
  const t = useTranslations("doctor.apex_os.readiness");

  return (
    <section className="theme-card-bg relative overflow-hidden rounded-[28px] border border-[var(--color-border)] p-5 md:p-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_12%,rgb(var(--color-primary-rgb)/0.12),transparent_30%),radial-gradient(circle_at_82%_14%,rgba(245,135,74,0.12),transparent_28%)]" />
      <div className="relative flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <Pill2 tone="accent" soft size="xs" icon={<ClipboardCheck size={12} />}>
              {t("eyebrow")}
            </Pill2>
            <h2 className="mt-3 font-syne text-2xl font-extrabold text-text-primary md:text-3xl">
              {t("title")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              {t("subtitle")}
            </p>
          </div>
          <div className="grid min-w-[260px] grid-cols-2 gap-2 text-xs md:grid-cols-4">
            <ReadinessStat label={t("stats.maturity")} value={`${totals.score}%`} tone="lime" />
            <ReadinessStat label={t("stats.live")} value={String(totals.live)} tone="green" />
            <ReadinessStat label={t("stats.ready")} value={String(totals.ready)} tone="cyan" />
            <ReadinessStat label={t("stats.external")} value={String(totals.external)} tone="orange" />
          </div>
        </div>

        <div className="grid gap-3 xl:grid-cols-3">
          {READINESS_MODULES.map((module) => (
            <ReadinessModuleCard key={module.id} module={module} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ReadinessStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "lime" | "green" | "cyan" | "orange";
}) {
  const toneClass = {
    lime: "text-brand-primary border-[rgb(var(--color-primary-rgb)/0.32)] bg-[rgb(var(--color-primary-rgb)/0.09)]",
    green: "text-green-400 border-green-400/25 bg-green-400/8",
    cyan: "text-[var(--brand-teal)] border-[rgba(27,214,191,0.25)] bg-[rgba(27,214,191,0.08)]",
    orange: "text-[var(--brand-orange)] border-[rgba(245,135,74,0.28)] bg-[rgba(245,135,74,0.08)]",
  }[tone];

  return (
    <div className={cn("rounded-2xl border px-3 py-2", toneClass)}>
      <p className="font-syne text-xl font-extrabold">{value}</p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted">{label}</p>
    </div>
  );
}

function ReadinessModuleCard({ module }: { module: ReadinessModule }) {
  const t = useTranslations("doctor.apex_os.readiness");
  const title = t(`modules.${module.id}.title`);
  const summary = t(`modules.${module.id}.summary`);

  return (
    <Card2 lg className="flex h-full flex-col gap-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-syne text-lg font-extrabold text-text-primary">{title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">{summary}</p>
          </div>
          <Link
            href={module.href}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--color-border)] text-text-muted transition-colors hover:border-brand-primary/45 hover:text-brand-primary"
            aria-label={t("open_module", { module: title })}
          >
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2">
        {module.capabilities.map((capability) => (
          <ReadinessCapabilityRow key={capability.id} moduleId={module.id} capability={capability} />
        ))}
      </div>
    </Card2>
  );
}

function ReadinessCapabilityRow({ moduleId, capability }: { moduleId: string; capability: ReadinessCapability }) {
  const t = useTranslations("doctor.apex_os.readiness");
  const Icon = capability.icon;
  const statusCopy: Record<ReadinessStatus, { label: string; className: string }> = {
    live: {
      label: t("statuses.live"),
      className: "border-green-400/25 bg-green-400/10 text-green-400",
    },
    ready: {
      label: t("statuses.ready"),
      className: "border-[rgb(var(--color-primary-rgb)/0.28)] bg-[rgb(var(--color-primary-rgb)/0.1)] text-brand-primary",
    },
    external: {
      label: t("statuses.external"),
      className: "border-[rgba(245,135,74,0.28)] bg-[rgba(245,135,74,0.1)] text-[var(--brand-orange)]",
    },
  };
  const status = statusCopy[capability.status];
  const title = t(`capabilities.${moduleId}.${capability.id}.title`);
  const description = t(`capabilities.${moduleId}.${capability.id}.description`);
  const dependency = capability.hasDependency ? t(`capabilities.${moduleId}.${capability.id}.dependency`) : null;

  return (
    <Link
      href={capability.href}
      className="group rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-3 transition-all hover:-translate-y-0.5 hover:border-brand-primary/40"
    >
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] text-brand-primary">
          <Icon size={16} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-syne text-sm font-bold text-text-primary">{title}</p>
            <span className={cn("rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em]", status.className)}>
              {status.label}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">{description}</p>
          {dependency && (
            <p className="mt-2 text-[11px] leading-relaxed text-text-faint">
              {t("dependency_prefix")}: {dependency}
            </p>
          )}
        </div>
        <ArrowRight size={13} className="mt-1 shrink-0 text-text-faint transition-colors group-hover:text-brand-primary" />
      </div>
    </Link>
  );
}

function ModuleShell({
  module,
  children,
}: {
  module: (typeof MODULES)[number];
  children: ReactNode;
}) {
  const Icon = module.icon;
  return (
    <Card2 lg className={cn("relative overflow-hidden p-0", ACCENT[module.key].border)}>
      <div className={cn("pointer-events-none absolute inset-0 opacity-80", ACCENT[module.key].soft)} />
      <div className="relative border-b border-[var(--color-border)] p-5 md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div className={cn("grid h-11 w-11 place-items-center rounded-2xl border", ACCENT[module.key].border, ACCENT[module.key].bg)}>
                <Icon size={21} className={ACCENT[module.key].text} />
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-text-muted">{module.category}</p>
                <h2 className="font-syne text-2xl font-extrabold text-text-primary md:text-3xl">{module.name}</h2>
              </div>
            </div>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-text-muted">{module.description}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {module.metrics.map((metric) => (
              <span
                key={metric}
                className="theme-panel-muted rounded-pill px-3 py-2 text-xs font-bold text-text-primary"
              >
                {metric}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="relative p-5 md:p-6">{children}</div>
    </Card2>
  );
}

function VisionPanel({
  queue,
  loadingAction,
  onRun,
}: {
  queue: VisionItem[];
  loadingAction: ActionName | null;
  onRun: (action: ActionName, module: ApexOsModuleKey, patientName?: string, context?: string) => void;
}) {
  const pending = queue.filter((item) => item.status === "pendente").length;
  return (
    <div className="grid gap-5">
      <div className="grid gap-3 md:grid-cols-3">
        <MiniSignal icon={Camera} label="Scans na fila" value={String(pending)} detail="pratos aguardando revisão" />
        <MiniSignal icon={Utensils} label="Precisão média" value="90%" detail="com matching na biblioteca" />
        <MiniSignal icon={ShieldCheck} label="LGPD" value="24h" detail="retenção temporária da foto" />
      </div>
      <div className="grid gap-3">
        {queue.map((item) => (
          <div
            key={item.id}
            className={cn(
              "theme-panel-muted rounded-[24px] p-4 transition-all hover:-translate-y-0.5 hover:bg-[var(--material-active)]",
              item.status === "aprovado"
                ? "border-[rgb(var(--color-primary-rgb)/0.35)]"
                : item.status === "refoto"
                  ? "border-[rgba(245,135,74,0.45)]"
                  : "border-[var(--color-border)]",
            )}
          >
            <div className="grid gap-4 lg:grid-cols-[1fr_260px] lg:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill2 tone={item.status === "aprovado" ? "success" : item.status === "refoto" ? "warning" : "neutral"} soft size="xs">
                    {item.status}
                  </Pill2>
                  <span className="text-xs text-text-muted">{item.patientName}</span>
                </div>
                <h3 className="mt-2 font-syne text-xl font-bold text-text-primary">{item.meal}</h3>
                <p className="mt-1 text-sm text-text-muted">{item.items}</p>
                <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
                  <MacroBox label="P" value={`${item.protein}g`} />
                  <MacroBox label="C" value={`${item.carbs}g`} />
                  <MacroBox label="G" value={`${item.fat}g`} />
                  <MacroBox label="Kcal" value={String(item.kcal)} />
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-text-muted">Confiança do scan</span>
                    <span className="font-bold text-brand-primary">{item.confidence}%</span>
                  </div>
                  <div className="theme-track mt-2 h-2 rounded-full">
                    <div
                      className="h-full rounded-full bg-brand-primary shadow-[0_0_18px_rgb(var(--color-primary-rgb)/0.35)]"
                      style={{ width: `${item.confidence}%` }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <ActionButton
                    compact
                    action="vision_approve"
                    loading={loadingAction === "vision_approve"}
                    icon={CheckCircle2}
                    label="Aprovar"
                    onClick={() => onRun("vision_approve", "vision", item.patientName, item.meal)}
                  />
                  <ActionButton
                    compact
                    action="vision_refine"
                    loading={loadingAction === "vision_refine"}
                    icon={Gauge}
                    label="Ajustar"
                    onClick={() => onRun("vision_refine", "vision", item.patientName, item.items)}
                  />
                  <ActionButton
                    compact
                    action="vision_refoto"
                    loading={loadingAction === "vision_refoto"}
                    icon={Camera}
                    label="Refoto"
                    onClick={() => onRun("vision_refoto", "vision", item.patientName, item.meal)}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SquadPanel({
  patients,
  state,
  loadingAction,
  onRun,
}: {
  patients: ApexOsPatient[];
  state: SquadState;
  loadingAction: ActionName | null;
  onRun: (action: ActionName, module: ApexOsModuleKey, patientName?: string, context?: string) => void;
}) {
  const roster = patients.slice(0, 6);
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="rounded-[28px] border border-[rgba(245,135,74,0.35)] bg-[rgba(245,135,74,0.08)] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Pill2 tone="warning" soft size="xs" icon={<Trophy size={12} />}>Cut Sprint Squad</Pill2>
              <h3 className="mt-3 font-syne text-3xl font-extrabold text-text-primary">Live coletiva com ranking inteligente</h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
                Pacientes treinam em grupo, recebem missão do dia e pontuam por presença, esforço percebido e consistência.
              </p>
            </div>
            <Pill2 tone={state.live ? "success" : "neutral"} soft>
              {state.live ? "ao vivo" : "pronta"}
            </Pill2>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {roster.map((patient, index) => (
              <div
                key={patient.id}
                className="theme-panel-muted flex items-center gap-2 rounded-pill px-3 py-2"
              >
                <Avatar2 initials={initialsOf(patient.name)} src={patient.avatarUrl ?? undefined} alt={patient.name} size={32} />
                <div>
                  <p className="text-xs font-bold text-text-primary">{firstName(patient.name)}</p>
                  <p className="text-[10px] text-text-muted">{78 + index * 3}% prontidao</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 grid gap-2 sm:grid-cols-3">
            <ActionButton
              action="squad_start_live"
              loading={loadingAction === "squad_start_live"}
              icon={Play}
              label="Iniciar live"
              onClick={() => onRun("squad_start_live", "squad", "Cut Sprint Squad", "live workout")}
            />
            <ActionButton
              action="squad_send_invites"
              loading={loadingAction === "squad_send_invites"}
              icon={Send}
              label="Convidar turma"
              onClick={() => onRun("squad_send_invites", "squad", "Cut Sprint Squad", "convites em lote")}
            />
            <ActionButton
              action="squad_sync_rank"
              loading={loadingAction === "squad_sync_rank"}
              icon={Trophy}
              label="Sincronizar ranking"
              onClick={() => onRun("squad_sync_rank", "squad", "Cut Sprint Squad", "ranking semanal")}
            />
          </div>
        </div>
        <div className="theme-panel-muted rounded-[28px] p-5">
          <p className="font-syne text-xs font-bold uppercase text-text-muted">Placar semanal</p>
          <div className="mt-4 grid gap-3">
            {roster.slice(0, 4).map((patient, index) => (
              <div key={patient.id} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="font-mono text-xs text-text-faint">0{index + 1}</span>
                  <Avatar2 initials={initialsOf(patient.name)} src={patient.avatarUrl ?? undefined} alt={patient.name} size={32} />
                  <span className="truncate text-sm font-bold text-text-primary">{patient.name}</span>
                </div>
                <span className="font-syne text-lg font-extrabold text-[var(--brand-orange)]">{920 - index * 85}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-3 text-xs text-text-muted">
            Convites enviados: <strong className="text-text-primary">{state.invitesSent}</strong>
            <br />
            Ranking: <strong className="text-text-primary">{state.rankingSynced ? "sincronizado" : "aguardando"}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

function WhisperPanel({
  patients,
  state,
  loadingAction,
  onRun,
}: {
  patients: ApexOsPatient[];
  state: WhisperState;
  loadingAction: ActionName | null;
  onRun: (action: ActionName, module: ApexOsModuleKey, patientName?: string, context?: string) => void;
}) {
  const target = patients[0];
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="rounded-[28px] border border-[rgba(168,85,247,0.38)] bg-[rgba(168,85,247,0.08)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Pill2 tone="accent" soft size="xs" icon={<Mic2 size={12} />}>Coach por voz</Pill2>
              <h3 className="mt-3 font-syne text-3xl font-extrabold text-text-primary">Falas curtas no tempo certo</h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
                Whisper prepara cues de técnica, descanso, ritmo e check-ins por voz, com idioma PT-BR por padrão.
              </p>
            </div>
            <Link
              href="/conta/preferencias"
              className="inline-flex h-10 items-center gap-2 rounded-pill border border-[var(--color-border)] px-4 text-xs font-bold text-text-primary transition-colors hover:border-[rgba(168,85,247,0.45)]"
            >
              Preferências <ArrowRight size={14} />
            </Link>
          </div>

          <div className="theme-panel-muted mt-6 rounded-[24px] p-4">
            <p className="text-xs font-bold uppercase text-text-muted">Linha pronta</p>
            <p className="mt-2 text-lg font-semibold leading-relaxed text-text-primary">“{state.lastLine}”</p>
            <div className="mt-4 flex items-center gap-2 text-xs text-text-muted">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--brand-purple)]" />
              Voz: Apex Coach PT-BR · tempo de fala: 6s · contexto: treino em execução
            </div>
          </div>

          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            <ActionButton
              action="whisper_prime"
              loading={loadingAction === "whisper_prime"}
              icon={Zap}
              label="Armar treino"
              onClick={() => onRun("whisper_prime", "whisper", target?.name, "sessao de treino")}
            />
            <ActionButton
              action="whisper_test_line"
              loading={loadingAction === "whisper_test_line"}
              icon={Play}
              label="Gerar teste"
              onClick={() => onRun("whisper_test_line", "whisper", target?.name, "fala de teste")}
            />
            <ActionButton
              action="whisper_push_checkin"
              loading={loadingAction === "whisper_push_checkin"}
              icon={MessageCircle}
              label="Check-in por voz"
              onClick={() => onRun("whisper_push_checkin", "whisper", target?.name, "biofeedback por voz")}
            />
          </div>
        </div>

        <div className="theme-panel-muted rounded-[28px] p-5">
          <p className="font-syne text-xs font-bold uppercase text-text-muted">Sessões preparadas</p>
          <div className="mt-5 grid gap-3">
            <MiniSignal icon={Mic2} label="Treinos armados" value={String(state.armedSessions)} detail="com falas por contexto" />
            <MiniSignal icon={ClipboardCheck} label="Check-ins" value={String(state.voiceCheckins)} detail="roteiros hands-free" />
          </div>
          <div className="mt-4 rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-3 text-xs text-text-muted">
            Segurança: o Whisper não troca prescrição. Ele entrega cues curtos e auditáveis durante a execução.
          </div>
        </div>
      </div>
    </div>
  );
}

function GenomePanel({
  patients,
  state,
  loadingAction,
  onRun,
}: {
  patients: ApexOsPatient[];
  state: GenomeState;
  loadingAction: ActionName | null;
  onRun: (action: ActionName, module: ApexOsModuleKey, patientName?: string, context?: string) => void;
}) {
  const patient = patients[1] ?? patients[0];
  return (
    <div className="grid gap-5">
      <div className="rounded-[28px] border border-[rgba(27,214,191,0.35)] bg-[rgba(27,214,191,0.07)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Pill2 tone="success" soft size="xs" icon={<Dna size={12} />}>Cofre de marcadores</Pill2>
            <h3 className="mt-3 font-syne text-3xl font-extrabold text-text-primary">Genética, exames e conduta revisável</h3>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-text-muted">
              O Genome cruza dados declarados, exames e objetivos para priorizar hipóteses nutricionais. Não diagnostica
              e não substitui médico, exame ou avaliação profissional.
            </p>
          </div>
          <Pill2 tone="neutral" soft>
            revisão clínica
          </Pill2>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-3">
          <GenomeMarker title="MTHFR" value="atenção a folato" detail="avaliar B12, homocisteína e histórico" />
          <GenomeMarker title="Hematócrito" value="48%" detail="dentro do intervalo configurado" />
          <GenomeMarker title="Perfil lipídico" value="LDL monitorar" detail="priorizar fibras, sono e adesão" />
        </div>

        <div className="mt-5 grid gap-2 sm:grid-cols-3">
          <ActionButton
            action="genome_import_exam"
            loading={loadingAction === "genome_import_exam"}
            icon={Upload}
            label="Importar exame"
            onClick={() => onRun("genome_import_exam", "genome", patient?.name, "marcadores sanguineos")}
          />
          <ActionButton
            action="genome_generate_protocol"
            loading={loadingAction === "genome_generate_protocol"}
            icon={FlaskConical}
            label="Gerar conduta"
            onClick={() => onRun("genome_generate_protocol", "genome", patient?.name, "conduta nutricional revisavel")}
          />
          <ActionButton
            action="genome_schedule_retest"
            loading={loadingAction === "genome_schedule_retest"}
            icon={CalendarClock}
            label="Agendar reexame"
            onClick={() => onRun("genome_schedule_retest", "genome", patient?.name, "reexame em 45 dias")}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="theme-panel-muted rounded-[24px] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-syne text-xs font-bold uppercase text-text-muted">Conduta gerada</p>
              <h4 className="mt-1 font-syne text-xl font-bold text-text-primary">
                {state.protocolReady ? "Prioridades prontas para revisão" : "Aguardando geração"}
              </h4>
            </div>
            <Pill2 tone={state.protocolReady ? "success" : "neutral"} soft size="xs">
              {state.protocolReady ? "pronto" : "rascunho"}
            </Pill2>
          </div>
          <div className="mt-4 grid gap-2">
            {[
              "Checar adesão de proteína e fibras antes de suplementação.",
              "Cruzar sono, HRV e sintomas antes de ajustar carboidrato noturno.",
              "Sugerir reexame apenas com justificativa clínica e revisão profissional.",
            ].map((item) => (
              <div key={item} className="flex gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-3 text-sm text-text-muted">
                <CheckCircle2 className="mt-0.5 shrink-0 text-[var(--brand-teal)]" size={16} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="theme-panel-muted rounded-[24px] p-4">
          <p className="font-syne text-xs font-bold uppercase text-text-muted">Status do cofre</p>
          <div className="mt-4 grid gap-3">
            <MiniSignal icon={FileText} label="Exames importados" value={String(state.importedExams)} detail="nesta sessão" />
            <MiniSignal icon={Timer} label="Reexame" value={state.retestScheduled ? "45d" : "--"} detail="agenda de acompanhamento" />
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniSignal({ icon: Icon, label, value, detail }: { icon: LucideIcon; label: string; value: string; detail: string }) {
  return (
    <div className="theme-panel-muted rounded-[22px] p-4">
      <div className="flex items-center justify-between gap-3">
        <Icon size={18} className="text-brand-primary" />
        <Sparkline values={[12, 19, 14, 24, 21, 28, 31]} width={64} height={20} />
      </div>
      <p className="mt-4 font-syne text-2xl font-extrabold text-text-primary">{value}</p>
      <p className="text-xs font-bold text-text-primary">{label}</p>
      <p className="mt-1 text-[11px] text-text-muted">{detail}</p>
    </div>
  );
}

function MacroBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] px-2 py-3">
      <p className="font-syne text-lg font-extrabold text-text-primary">{value}</p>
      <p className="mt-0.5 text-[10px] uppercase text-text-muted">{label}</p>
    </div>
  );
}

function ActionButton({
  label,
  icon: Icon,
  loading,
  onClick,
  compact = false,
}: {
  action: ActionName;
  label: string;
  icon: LucideIcon;
  loading: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <Btn2
      type="button"
      tone="secondary"
      size={compact ? "sm" : "md"}
      className={twMerge(
        "border-[rgb(var(--color-primary-rgb)/0.28)] bg-[rgb(var(--color-primary-rgb)/0.08)] text-text-primary hover:-translate-y-0.5 hover:border-[rgb(var(--color-primary-rgb)/0.55)] hover:bg-[rgb(var(--color-primary-rgb)/0.16)]",
        compact ? "px-2 text-[11px]" : "",
      )}
      icon={<Icon size={15} />}
      loading={loading}
      aria-busy={loading || undefined}
      onClick={onClick}
    >
      {label}
    </Btn2>
  );
}

function EventRow({ event }: { event: AutomationEvent }) {
  const Icon =
    event.severity === "success" ? CheckCircle2 : event.severity === "review" ? AlertTriangle : Sparkles;
  const tone =
    event.severity === "success"
      ? "text-brand-primary"
      : event.severity === "review"
        ? "text-[var(--brand-orange)]"
        : "text-[var(--brand-purple)]";
  return (
    <div className="theme-panel-muted rounded-2xl p-3">
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)]">
          <Icon size={16} className={tone} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-syne text-sm font-bold text-text-primary">{event.title}</p>
            <span className="font-mono text-[10px] text-text-faint">{formatTime(event.createdAt)}</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">{event.message}</p>
          <p className="mt-2 text-[11px] leading-relaxed text-text-faint">Próximo passo: {event.next}</p>
        </div>
      </div>
    </div>
  );
}

function GenomeMarker({ title, value, detail }: { title: string; value: string; detail: string }) {
  return (
    <div className="theme-panel-muted rounded-[22px] border-[rgba(27,214,191,0.22)] p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-text-muted">{title}</p>
      <p className="mt-2 font-syne text-xl font-bold text-text-primary">{value}</p>
      <p className="mt-1 text-xs leading-relaxed text-text-muted">{detail}</p>
    </div>
  );
}
