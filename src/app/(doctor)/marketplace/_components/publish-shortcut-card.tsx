import Link from "next/link";
import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Props {
  href: string;
  icon: LucideIcon;
  label: string;
  description: string;
  disabled?: boolean;
}

export function PublishShortcutCard({ href, icon: Icon, label, description, disabled }: Props) {
  const t = useTranslations("doctor.marketplace.publish_shortcut");

  return (
    <div
      className={`apex-card p-4 flex items-center gap-3 ${
        disabled ? "opacity-60" : "hover:border-brand-primary-soft-40 transition-colors"
      }`}
      aria-disabled={disabled || undefined}
    >
      <div className="w-10 h-10 rounded-xl bg-brand-primary-soft-15 flex items-center justify-center text-brand-primary flex-shrink-0">
        <Icon size={18} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary truncate">{label}</p>
        <p className="text-[11px] text-text-muted truncate">{description}</p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {disabled ? (
          <span className="text-xs px-3 py-1.5 rounded-full bg-text-muted/20 text-text-muted">
            Roadmap
          </span>
        ) : (
          <Link
            href={href}
            className="text-xs px-3 py-1.5 rounded-full bg-brand-primary text-bg-app font-medium hover:opacity-90 transition-opacity"
          >
            {t("new")}
          </Link>
        )}
        <button
          type="button"
          disabled
          title={t("apex_title")}
          className="text-xs px-3 py-1.5 rounded-full border border-[var(--color-border)] text-text-muted inline-flex items-center gap-1 opacity-50 cursor-not-allowed"
        >
          <Sparkles size={11} /> Apex
        </button>
      </div>
    </div>
  );
}
