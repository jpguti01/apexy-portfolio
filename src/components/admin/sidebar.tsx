"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BellPlus,
  BrainCircuit,
  Building2,
  Calendar,
  ChevronDown,
  Clapperboard,
  CreditCard,
  Dumbbell,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MessageSquare,
  Newspaper,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UserRoundCheck,
  Users,
  Utensils,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ApexySymbol } from "@/components/brand/apexy-logo";
import { ApexClinicoIcon } from "@/components/icons/apex-clinico-icon";
import { ThemeToggleButton } from "@/components/theme/theme-toggle-button";
import { cn } from "@/lib/utils";
import type { SidebarCounts } from "@/lib/admin/sidebar-counts";

interface SidebarProps {
  profile: {
    name: string;
    role: string;
    avatar_url: string | null;
  };
  counts: SidebarCounts;
}

type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon | typeof ApexClinicoIcon;
  badge?: string | null;
  badgeKind?: "neutral" | "warning" | "alert";
  hideWhenEmpty?: boolean;
};

const COLLAPSE_KEY_MAIS = "apex.admin.sidebar.mais.collapsed";
const COLLAPSE_KEY_SPEC = "apex.admin.sidebar.spec.collapsed";

function formatBRLCompact(amount: number): string {
  if (amount >= 1000) return `R$ ${(amount / 1000).toFixed(1).replace(".", ",")}k`;
  return `R$ ${Math.round(amount)}`;
}

function essenciaisItems(counts: SidebarCounts): AdminNavItem[] {
  const items: AdminNavItem[] = [
    {
      href: "/saude",
      label: "Saúde",
      icon: HeartPulse,
      badge: counts.gymInviteAlerts > 0 ? String(counts.gymInviteAlerts) : null,
      badgeKind: "alert",
    },
    { href: "/crm", label: "CRM", icon: LayoutGrid },
    {
      href: "/admin/gyms",
      label: "Academias",
      icon: Building2,
      // Não esconde quando 0 — admin precisa do entry-point pra criar a 1ª.
      // O badge usa o count de gym_invites pendentes/expirados.
      badge: counts.gymInviteAlerts > 0 ? String(counts.gymInviteAlerts) : null,
      badgeKind: "warning",
    },
    {
      href: "/financeiro",
      label: "Financeiro",
      icon: WalletCards,
      badge:
        counts.paymentsOverdueAmount > 0
          ? formatBRLCompact(counts.paymentsOverdueAmount)
          : null,
      badgeKind: "alert",
    },
    // /apex eh role-aware: admin vê AdminChat (privado), doctor vê
    // ApexChat multi-domain (clinical). Vide src/app/(doctor)/apex/page.tsx.
    { href: "/apex", label: "Apex", icon: ApexClinicoIcon },
  ];

  return items;
}

function maisItems(counts: SidebarCounts): AdminNavItem[] {
  return [
    {
      href: "/feedbacks",
      label: "Feedbacks",
      icon: MessageSquare,
      badge: counts.feedbacksPending > 0 ? String(counts.feedbacksPending) : null,
      badgeKind: "warning",
    },
    {
      href: "/reviews-reports",
      label: "Reports",
      icon: ShieldAlert,
      badge: counts.reportsOpen > 0 ? String(counts.reportsOpen) : null,
      badgeKind: "warning",
    },
    { href: "/apex-metrics", label: "Métricas Apex IA", icon: Sparkles },
    { href: "/intelligence", label: "Intelligence", icon: BrainCircuit },
    { href: "/growth", label: "Growth SEO", icon: Search },
    { href: "/updates", label: "Novidades", icon: BellPlus },
    { href: "/configuracoes", label: "Configurações", icon: Settings },
  ];
}

type SpecialistSubGroup = {
  label: string;
  /** Cor do ponto/decoração (CSS color value). */
  accent: string;
  items: AdminNavItem[];
};

function specialistGroups(counts: SidebarCounts): SpecialistSubGroup[] {
  return [
    {
      label: "Hoje",
      accent: "rgb(var(--color-primary-rgb))",
      items: [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        {
          href: "/pacientes",
          label: "Pacientes",
          icon: Users,
          badge:
            counts.patientsNewThisWeek > 0
              ? `+${counts.patientsNewThisWeek}`
              : null,
          badgeKind: "neutral",
        },
        {
          href: "/admin/especialistas",
          label: "Especialistas",
          icon: UserRoundCheck,
        },
        {
          href: "/agenda",
          label: "Agenda",
          icon: Calendar,
          badge:
            counts.appointmentsToday > 0
              ? `${counts.appointmentsToday} hoje`
              : null,
          badgeKind: "warning",
        },
        { href: "/prescricoes", label: "Prescrições", icon: FileText },
      ],
    },
    {
      label: "Catálogo",
      accent: "rgb(212 245 106)", // blue-400
      items: [
        { href: "/alimentos", label: "Alimentos", icon: Utensils },
        { href: "/exercicios", label: "Exercícios", icon: Dumbbell },
      ],
    },
    {
      label: "Operação",
      accent: "rgb(251 191 36)", // amber-400
      items: [
        {
          href: "/pulse",
          label: "Pulse Live",
          icon: Activity,
          badge: counts.pulseLiveActivity > 0 ? "● live" : null,
          badgeKind: counts.pulseLiveActivity > 0 ? "alert" : "neutral",
        },
        { href: "/ganhos", label: "Ganhos", icon: TrendingUp },
        { href: "/preferencias/plano", label: "Plano", icon: CreditCard },
        { href: "/conteudo", label: "Conteúdo", icon: Newspaper },
        { href: "/studio", label: "Apex Studio", icon: Clapperboard },
      ],
    },
  ];
}

export function AdminSidebar({ profile, counts }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const [maisCollapsed, setMaisCollapsed] = useState(false);
  const [specCollapsed, setSpecCollapsed] = useState(true);

  useEffect(() => {
    const mais = localStorage.getItem(COLLAPSE_KEY_MAIS);
    const spec = localStorage.getItem(COLLAPSE_KEY_SPEC);
    if (mais !== null) setMaisCollapsed(mais === "1");
    if (spec !== null) setSpecCollapsed(spec === "1");
  }, []);

  function toggleMais() {
    setMaisCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(COLLAPSE_KEY_MAIS, next ? "1" : "0");
      return next;
    });
  }

  function toggleSpec() {
    setSpecCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(COLLAPSE_KEY_SPEC, next ? "1" : "0");
      return next;
    });
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  const initials = profile.name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  const essenciais = essenciaisItems(counts);
  const mais = maisItems(counts);
  const specGroups = specialistGroups(counts);

  const maisPendingBadge = mais
    .filter((m) => m.badge)
    .reduce((acc, m) => acc + (Number(m.badge) || 0), 0);

  const specPendingBadge = specGroups
    .flatMap((g) => g.items)
    .filter((it) => it.badge && it.badgeKind !== "neutral")
    .reduce((acc, it) => acc + (Number(String(it.badge).replace(/\D+/g, "")) || 1), 0);

  const hasAnyAlert = essenciais.some((e) => e.badgeKind === "alert" && e.badge);

  return (
    <aside
      className={cn(
        "apex-sidebar fixed bottom-0 left-0 top-0 z-40 flex w-64 flex-col overflow-hidden",
        "bg-[var(--color-bg)] text-[var(--color-text)]",
      )}
    >
      {/* Ambient gradient background — radial top + subtle vignette */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 60% at 0% 0%, rgb(var(--color-primary-rgb) / 0.06), transparent 55%), radial-gradient(80% 50% at 100% 100%, rgb(var(--color-primary-rgb) / 0.03), transparent 65%)",
        }}
      />

      {/* Brand area */}
      <div className="relative border-b border-[var(--color-border)]/40 px-5 py-6">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div
              aria-hidden
              className="absolute inset-0 -m-2 rounded-full blur-xl opacity-50"
              style={{ background: "rgb(var(--color-primary-rgb) / 0.18)" }}
            />
            <ApexySymbol size={34} className="relative" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-syne text-base font-bold leading-tight text-[var(--color-text)]">
              Apexy
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-muted)]">
                Administração
              </span>
              {hasAnyAlert && (
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse"
                  aria-hidden
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="scrollbar-none relative flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <SidebarItems items={essenciais} pathname={pathname} />

        <SectionDivider />

        <CollapsibleSection
          label="Mais"
          collapsed={maisCollapsed}
          onToggle={toggleMais}
          collapsedBadge={maisCollapsed && maisPendingBadge > 0 ? String(maisPendingBadge) : null}
        >
          <SidebarItems items={mais} pathname={pathname} />
        </CollapsibleSection>

        <SectionDivider />

        <CollapsibleSection
          label="Especialista"
          collapsed={specCollapsed}
          onToggle={toggleSpec}
          collapsedBadge={
            specCollapsed && specPendingBadge > 0 ? String(specPendingBadge) : null
          }
        >
          <div className="space-y-3">
            {specGroups.map((group) => (
              <div key={group.label}>
                <SubSectionLabel label={group.label} accent={group.accent} />
                <SidebarItems items={group.items} pathname={pathname} />
              </div>
            ))}
          </div>
        </CollapsibleSection>
      </nav>

      {/* Footer / profile */}
      <div className="relative border-t border-[var(--color-border)]/40 px-3 py-3">
        <div className="flex items-center gap-2 rounded-xl px-2 py-2 hover:bg-white/[0.03] transition-colors">
          <div className="relative">
            <div
              aria-hidden
              className="absolute inset-0 rounded-full"
              style={{
                background:
                  "linear-gradient(135deg, rgb(var(--color-primary-rgb) / 0.35), rgb(var(--color-primary-rgb) / 0.1))",
                padding: 1,
                WebkitMask:
                  "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                WebkitMaskComposite: "xor",
                maskComposite: "exclude",
              }}
            />
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[var(--color-bg2)]">
              <span className="text-xs font-bold text-[var(--color-text)]">{initials}</span>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-[var(--color-text)]">
              {profile.name}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted)]">
              Administrador
            </p>
          </div>
          <ThemeToggleButton variant="ghost" placement="up" align="left" />
          <button
            onClick={signOut}
            className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--color-muted)] hover:bg-white/[0.05] hover:text-red-400 transition-colors"
            title="Sair"
            aria-label="Sair"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}

function SidebarItems({
  items,
  pathname,
}: {
  items: AdminNavItem[];
  pathname: string;
}) {
  return (
    <div className="space-y-0.5">
      {items.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        const isCritical = item.badgeKind === "alert" && !!item.badge;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium",
              "transition-all duration-200 ease-out",
              isActive
                ? "text-[var(--color-text)]"
                : "text-[var(--color-muted)] hover:text-[var(--color-text)] hover:translate-x-0.5",
            )}
            style={
              isActive
                ? {
                    background:
                      "linear-gradient(90deg, rgb(var(--color-primary-rgb) / 0.14), rgb(var(--color-primary-rgb) / 0.02) 70%, transparent)",
                  }
                : undefined
            }
          >
            {/* Active left bar */}
            {isActive && (
              <span
                aria-hidden
                className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full"
                style={{
                  background: "rgb(var(--color-primary-rgb))",
                  boxShadow:
                    "0 0 10px rgb(var(--color-primary-rgb) / 0.6), 0 0 24px rgb(var(--color-primary-rgb) / 0.3)",
                }}
              />
            )}
            {/* Hover ambient (inactive only) */}
            {!isActive && (
              <span
                aria-hidden
                className="absolute inset-0 rounded-xl bg-white/[0.04] opacity-0 group-hover:opacity-100 transition-opacity"
              />
            )}

            <span className="relative flex h-6 w-6 items-center justify-center">
              <Icon
                size={17}
                strokeWidth={isActive ? 2 : 1.75}
                className={cn(
                  "shrink-0 transition-all duration-200",
                  isActive && "drop-shadow-[0_0_6px_rgb(var(--color-primary-rgb)/0.6)]",
                )}
                style={{
                  color: isActive ? "rgb(var(--color-primary-rgb))" : undefined,
                }}
              />
            </span>

            <span className="relative flex-1 truncate">{item.label}</span>

            {item.badge && (
              <Badge kind={item.badgeKind ?? "neutral"} pulse={isCritical}>
                {item.badge}
              </Badge>
            )}
          </Link>
        );
      })}
    </div>
  );
}

function SectionDivider() {
  return (
    <div
      aria-hidden
      className="my-3 mx-3 h-px"
      style={{
        background:
          "linear-gradient(to right, transparent, rgb(var(--color-primary-rgb) / 0.12), transparent)",
      }}
    />
  );
}

function SubSectionLabel({ label, accent }: { label: string; accent: string }) {
  // Convert `rgb(R G B)` → `rgb(R G B / 0.X)` (CSS Color L4 slash syntax)
  const withAlpha = (a: number) => accent.replace(/\)$/, ` / ${a})`);
  return (
    <div className="flex items-center gap-2 px-3 py-1 mb-0.5">
      <span
        aria-hidden
        className="h-1.5 w-1.5 rounded-full"
        style={{
          background: accent,
          boxShadow: `0 0 6px ${withAlpha(0.6)}`,
        }}
      />
      <span className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
        {label}
      </span>
      <span
        aria-hidden
        className="flex-1 h-px"
        style={{
          background: `linear-gradient(to right, ${withAlpha(0.18)}, transparent)`,
        }}
      />
    </div>
  );
}

function CollapsibleSection({
  label,
  collapsed,
  onToggle,
  collapsedBadge,
  children,
}: {
  label: string;
  collapsed: boolean;
  onToggle: () => void;
  collapsedBadge: string | null;
  children: React.ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors group"
      >
        <ChevronDown
          size={11}
          strokeWidth={2.4}
          className={cn(
            "transition-transform duration-300 ease-out opacity-60 group-hover:opacity-100",
            collapsed && "-rotate-90",
          )}
        />
        <span>{label}</span>
        {collapsedBadge && (
          <span className="ml-auto">
            <Badge kind="warning" pulse={false}>
              {collapsedBadge}
            </Badge>
          </span>
        )}
      </button>
      <div
        className={cn(
          "overflow-hidden transition-all duration-300 ease-out",
          collapsed ? "max-h-0 opacity-0" : "max-h-[600px] opacity-100 mt-1",
        )}
      >
        {children}
      </div>
    </div>
  );
}

function Badge({
  kind,
  pulse,
  children,
}: {
  kind: "neutral" | "warning" | "alert";
  pulse: boolean;
  children: React.ReactNode;
}) {
  const cls =
    kind === "alert"
      ? "bg-red-500/15 text-red-300 ring-red-500/30 shadow-[0_0_12px_rgba(239,68,68,0.25)]"
      : kind === "warning"
        ? "bg-amber-500/15 text-amber-300 ring-amber-500/30"
        : "bg-white/[0.06] text-[var(--color-muted)] ring-white/10";
  return (
    <span
      className={cn(
        "relative inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold leading-none ring-1",
        cls,
      )}
    >
      {pulse && (
        <span
          aria-hidden
          className="absolute -left-1 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-red-400 animate-ping"
        />
      )}
      {children}
    </span>
  );
}
