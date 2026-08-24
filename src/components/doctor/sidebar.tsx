"use client";

import { type FocusEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { ApexySymbol } from "@/components/brand/apexy-logo";
import { getNavItemsForSpecialty, type NavGroup, type NavBadge } from "@/lib/doctor/nav-config";
import { getSpecialistAppConfig } from "@/lib/doctor/specialist-apps";
import { doctorNavKeyForHref } from "@/lib/doctor/nav-i18n";
import { HelpMenu } from "@/components/help/help-menu";
import { useRouteProgressLink } from "@/components/nav/route-progress-bar";
import { springLayout } from "@/lib/motion/presets";
import { useHoverPrefetch } from "@/lib/nav/prefetch";
import { cn } from "@/lib/utils";
import type { Tier } from "@/lib/tiers";

interface SidebarProps {
  name: string;
  specialty: string | null;
  collapsed: boolean;
  onExpand: () => void;
  onCollapse: () => void;
  tier?: Tier;
}

function Tooltip({ label, shortcut }: { label: string; shortcut?: string }) {
  return (
    <span className="material-bar pointer-events-none absolute left-full z-50 ml-2 flex items-center gap-2 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs text-text-primary opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
      <span>{label}</span>
      {shortcut && (
        <kbd className="rounded border border-[var(--color-border)] bg-[var(--material-control)] px-1 py-0.5 text-[9px]">
          {shortcut}
        </kbd>
      )}
    </span>
  );
}

function NavBadgePill({ badge, label }: { badge: NavBadge; label: string }) {
  const base = "ml-auto text-[8.5px] font-syne font-bold tracking-[0.08em] uppercase rounded-full px-1.5 py-0.5 leading-none flex-shrink-0";
  if (badge === "live") {
    return (
      <span className={`${base} bg-[var(--brand-red)]/15 text-[var(--brand-red)] flex items-center gap-1`}>
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-red)] animate-pulse" />
        {label}
      </span>
    );
  }
  if (badge === "novo") {
    return <span className={`${base} bg-brand-primary text-on-primary`}>{label}</span>;
  }
  if (badge === "beta") {
    return <span className={`${base} bg-[var(--brand-purple)]/15 text-[var(--brand-purple)]`}>{label}</span>;
  }
  // ia
  return <span className={`${base} bg-brand-primary-soft-15 text-brand-primary`}>{label}</span>;
}

const GROUP_ORDER: NavGroup[] = ["operacao", "clinico", "crescimento"];
type SidebarNavItemData = ReturnType<typeof getNavItemsForSpecialty>[number];

function SidebarNavItem({
  item,
  label,
  badgeLabel,
  isActive,
  collapsed,
}: {
  item: SidebarNavItemData;
  label: string;
  badgeLabel?: string;
  isActive: boolean;
  collapsed: boolean;
}) {
  const Icon = item.icon;
  const prefetchProps = useHoverPrefetch(item.href);
  const handleClick = useRouteProgressLink<HTMLAnchorElement>(item.href);
  const shouldReduceMotion = useReducedMotion();
  const layoutTransition = shouldReduceMotion ? { duration: 0 } : springLayout;

  return (
    <motion.div
      className="group relative"
      whileHover={collapsed || shouldReduceMotion ? undefined : { x: 2 }}
      transition={layoutTransition}
    >
      <Link
        href={item.href}
        {...prefetchProps}
        onClick={handleClick}
        data-tour={item.tourKey ? `nav-${item.tourKey}` : undefined}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "nav-source-link text-[13px] transition-[padding,gap,color] duration-[260ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
          collapsed ? "nav-source-link-collapsed justify-center px-0 py-2.5 gap-0" : "px-3 gap-3",
          isActive && "nav-source-link-motion-active"
        )}
      >
        {isActive && (
          <motion.span
            layoutId="doctor-sidebar-active-pill"
            className="nav-source-link-glide"
            transition={layoutTransition}
          >
            <span className="nav-source-link-rail" />
          </motion.span>
        )}
        <Icon
          size={17}
          className={cn("relative z-10 flex-shrink-0", isActive && "text-brand-primary")}
          strokeWidth={isActive ? 2.1 : 1.8}
        />
        <span className="sidebar-reveal-text relative z-10 truncate" data-hidden={collapsed}>
          {label}
        </span>
        {item.badge && badgeLabel && (
          <span className="sidebar-reveal-text relative z-10 ml-auto" data-hidden={collapsed}>
            <NavBadgePill badge={item.badge} label={badgeLabel} />
          </span>
        )}
      </Link>
      {collapsed && <Tooltip label={label} shortcut={item.shortcut} />}
    </motion.div>
  );
}

export function DoctorSidebar({ name, specialty, collapsed, onExpand, onCollapse, tier }: SidebarProps) {
  const t = useTranslations("doctor");
  const pathname = usePathname();
  const appConfig = getSpecialistAppConfig(specialty);
  const navItems = getNavItemsForSpecialty(specialty);
  const homePrefetchProps = useHoverPrefetch("/dashboard");
  const handleHomeClick = useRouteProgressLink<HTMLAnchorElement>("/dashboard");

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    const nextFocus = event.relatedTarget;
    if (!nextFocus || !event.currentTarget.contains(nextFocus as Node)) {
      onCollapse();
    }
  };

  return (
    <aside
      data-tier={tier}
      onMouseEnter={onExpand}
      onMouseLeave={onCollapse}
      onFocusCapture={onExpand}
      onBlurCapture={handleBlur}
      className={`material-sidebar sidebar-shell-motion fixed bottom-0 left-0 top-0 z-40 hidden flex-col overflow-visible lg:flex ${collapsed ? "w-16" : "w-60"}`}
    >
      <div className="border-b border-[var(--color-hairline)] px-3 py-5">
        <Link
          href="/dashboard"
          {...homePrefetchProps}
          onClick={handleHomeClick}
          className={cn(
            "flex items-center overflow-hidden transition-[gap,padding] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
            collapsed ? "justify-center gap-0" : "gap-3 px-2"
          )}
        >
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center">
            <ApexySymbol size={36} />
          </div>
          <div className="sidebar-reveal-text min-w-0 flex-col" data-hidden={collapsed}>
              <p className="truncate font-syne text-sm font-bold leading-tight text-text-primary" title={name}>
                {name}
              </p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.1em] text-text-muted">
                {t(`shell.roles.${appConfig.kind}`)}
              </p>
          </div>
        </Link>
      </div>

      <LayoutGroup id="doctor-sidebar-nav">
        <nav className="scrollbar-none flex-1 space-y-5 overflow-y-auto overflow-x-visible px-2 py-4">
          {GROUP_ORDER.map((group) => {
            const items = navItems.filter((n) => n.group === group);
            if (items.length === 0) return null;

            return (
              <div key={group}>
                {!collapsed && <p className="nav-section-label px-3 pb-2">{t(`nav.groups.${group}`)}</p>}
                {collapsed && <div className="nav-divider mx-3 mb-2" />}
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                    const itemKey = doctorNavKeyForHref(item.href);
                    const itemLabel = itemKey ? t(`nav.items.${itemKey}`) : item.label;
                    return (
                      <SidebarNavItem
                        key={item.href}
                        item={item}
                        label={itemLabel}
                        badgeLabel={item.badge ? t(`nav.badges.${item.badge}`) : undefined}
                        isActive={isActive}
                        collapsed={collapsed}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </LayoutGroup>

      <div className={`border-t border-[var(--color-hairline)] ${collapsed ? "px-2 py-2 flex justify-center" : "px-2 py-2"}`}>
        <HelpMenu portal="doctor" userName={name} variant={collapsed ? 'icon-only' : 'sidebar-row'} />
      </div>
    </aside>
  );
}
