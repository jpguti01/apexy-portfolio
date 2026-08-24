"use client";

import Link from "next/link";
import { LayoutGroup, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { getNavItemsForSpecialty } from "@/lib/doctor/nav-config";
import { getSpecialistAppConfig } from "@/lib/doctor/specialist-apps";
import { doctorNavKeyForHref } from "@/lib/doctor/nav-i18n";
import { useRouteProgressLink } from "@/components/nav/route-progress-bar";
import { springLayout, tapScale } from "@/lib/motion/presets";
import { useHoverPrefetch } from "@/lib/nav/prefetch";
import { cn } from "@/lib/utils";

type DoctorNavItem = ReturnType<typeof getNavItemsForSpecialty>[number];

function DoctorMobileNavEntry({
  navItem,
  label,
  isActive,
}: {
  navItem: DoctorNavItem;
  label: string;
  isActive: boolean;
}) {
  const Icon = navItem.icon;
  const prefetchProps = useHoverPrefetch(navItem.href, 40);
  const handleClick = useRouteProgressLink<HTMLAnchorElement>(navItem.href);

  return (
    <motion.div whileTap={tapScale} className="min-w-0 flex-1">
      <Link
        href={navItem.href}
        {...prefetchProps}
        onClick={handleClick}
        data-tour={navItem.tourKey ? `nav-${navItem.tourKey}` : undefined}
        aria-current={isActive ? "page" : undefined}
        className="relative flex min-h-[52px] w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-[16px] px-1 py-2"
      >
        {isActive && (
          <motion.span
            layoutId="doctor-mobile-nav-pill"
            className="absolute inset-0 rounded-[16px] bg-[var(--material-active)] shadow-[0_1px_0_rgba(255,255,255,0.08)_inset]"
            transition={springLayout}
          />
        )}
        <Icon
          size={20}
          strokeWidth={isActive ? 2.2 : 1.8}
          className={cn(
            "relative z-10 transition-colors",
            isActive ? "text-brand-primary" : "text-text-muted"
          )}
        />
        <span
          className={cn(
            "relative z-10 max-w-full truncate font-syne text-[10px] font-semibold transition-colors",
            isActive ? "text-text-primary" : "text-text-muted"
          )}
        >
          {label}
        </span>
      </Link>
    </motion.div>
  );
}

export function DoctorMobileNav({ specialty }: { specialty: string | null }) {
  const t = useTranslations("doctor");
  const pathname = usePathname();
  const appConfig = getSpecialistAppConfig(specialty);
  const navItems = getNavItemsForSpecialty(specialty);
  const currentNavItem = navItems.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const mobileNav = currentNavItem && !appConfig.mobileNav.some((item) => item.href === currentNavItem.href)
    ? [
        ...appConfig.mobileNav.slice(0, -1),
        { href: currentNavItem.href, label: currentNavItem.label },
      ]
    : appConfig.mobileNav;

  return (
    <LayoutGroup id="doctor-mobile-nav">
      <nav
        data-design="2.0"
        className="material-bar fixed left-4 right-4 z-50 flex justify-around rounded-[22px] p-1.5 lg:hidden"
        style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
        aria-label={t("mobile.nav_aria")}
      >
        {mobileNav.map((mobileItem) => {
          const navItem = navItems.find((item) => item.href === mobileItem.href);
          if (!navItem) return null;

          const isActive = pathname === navItem.href || pathname.startsWith(`${navItem.href}/`);
          const itemKey = doctorNavKeyForHref(navItem.href);

          return (
            <DoctorMobileNavEntry
              key={navItem.href}
              navItem={navItem}
              label={itemKey ? t(`nav.items.${itemKey}`) : mobileItem.label}
              isActive={isActive}
            />
          );
        })}
      </nav>
    </LayoutGroup>
  );
}
