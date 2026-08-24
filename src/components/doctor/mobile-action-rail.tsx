"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { getSpecialistAppConfig } from "@/lib/doctor/specialist-apps";
import { doctorQuickActionKeyForHref } from "@/lib/doctor/nav-i18n";
import { useRouteProgressLink } from "@/components/nav/route-progress-bar";
import { tapScale } from "@/lib/motion/presets";
import { useHoverPrefetch } from "@/lib/nav/prefetch";
import { cn } from "@/lib/utils";

interface Props {
  specialty: string | null;
  onOpenPalette: () => void;
}

type QuickAction = ReturnType<typeof getSpecialistAppConfig>["quickActions"][number];

function MobileQuickActionLink({ action, label }: { action: QuickAction; label: string }) {
  const Icon = action.icon;
  const prefetchProps = useHoverPrefetch(action.href, 40);
  const handleClick = useRouteProgressLink<HTMLAnchorElement>(action.href);

  return (
    <motion.div whileTap={tapScale} className="flex-shrink-0">
      <Link
        href={action.href}
        {...prefetchProps}
        onClick={handleClick}
        className={cn(
          "flex items-center gap-2 rounded-full border border-[var(--color-border)]",
          "bg-[var(--material-control)] px-3 py-1.5 text-xs text-text-primary",
          "transition-colors hover:border-[var(--color-border-mid)]"
        )}
      >
        <Icon size={13} className="text-text-muted" />
        <span>{label}</span>
      </Link>
    </motion.div>
  );
}

export function DoctorMobileActionRail({ specialty, onOpenPalette }: Props) {
  const t = useTranslations("doctor");
  const appConfig = getSpecialistAppConfig(specialty);

  return (
    <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden" aria-label={t("mobile.quick_aria")}>
      <motion.button
        whileTap={tapScale}
        type="button"
        onClick={onOpenPalette}
        className="apple-quiet-button flex flex-shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs text-text-muted"
        aria-label={t("topbar.search_placeholder")}
      >
        <Search size={13} />
        <span>{t("topbar.search")}</span>
      </motion.button>

      {appConfig.quickActions.map((action) => {
        const actionKey = doctorQuickActionKeyForHref(action.href);
        return (
          <MobileQuickActionLink
            key={action.href}
            action={action}
            label={actionKey ? t(`dashboard.quick_actions.${actionKey}`) : action.label}
          />
        );
      })}
    </div>
  );
}
