import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowUpRight, CalendarPlus, Dumbbell, FilePlus2, Sparkles } from "lucide-react";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";

const ACTIONS = [
  { href: "/agenda", labelKey: "release_slot", icon: CalendarPlus, rgb: "212 245 106" },
  { href: "/prescricoes", labelKey: "new_nutrition_plan", icon: FilePlus2, rgb: "var(--color-primary-rgb)" },
  { href: "/prescricoes?tab=treino", labelKey: "new_workout_plan", icon: Dumbbell, rgb: "168 85 247" },
  { href: "/apex", labelKey: "open_apex", icon: Sparkles, rgb: "245 158 11" },
];

export function DashboardQuickActions() {
  const t = useTranslations("doctor.dashboard.quick_actions");

  return (
    <section className="bg-surface rounded-card border border-[var(--color-border)] overflow-hidden">
      <header className="px-5 py-3.5 border-b border-[var(--color-border)]">
        <h2 className="text-sm font-semibold text-text-primary">{t("title")}</h2>
      </header>
      <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2">
        {ACTIONS.map((a) => {
          const Icon = a.icon;
          return (
            <Link
              key={a.href}
              href={a.href}
              className="group relative isolate overflow-hidden rounded-input border border-[var(--color-hairline)] bg-[var(--material-card)] p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-primary-soft-30 hover:bg-[var(--material-active)]"
            >
              <div
                aria-hidden
                className="absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{ background: `radial-gradient(circle at 20% 0%, rgb(${a.rgb} / 0.13), transparent 46%)` }}
              />
              <div className="flex items-center justify-between gap-3">
                <ApexyIconBadge icon={Icon} rgb={a.rgb} tone={apexyIconToneFromRgb(a.rgb)} size="sm" />
                <ArrowUpRight size={12} className="text-text-muted transition-colors group-hover:text-brand-primary" />
              </div>
              <span className="mt-3 block text-xs font-semibold leading-snug text-text-primary">{t(a.labelKey)}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
