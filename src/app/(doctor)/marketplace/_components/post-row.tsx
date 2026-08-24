import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Bookmark, Eye, TrendingUp, type LucideIcon } from "lucide-react";
import { ApexyIconBadge } from "@/components/brand/apexy-icon-badge";

interface Props {
  href: string;
  icon: LucideIcon;
  title: string;
  status: "draft" | "published" | "archived";
  meta: string;
  views?: number;
  saves?: number;
  conversionRate?: number;
  shareTrigger?: ReactNode;
}

const STATUS_CLASS = {
  draft: "bg-yellow-500/15 text-yellow-300",
  published: "bg-brand-primary-soft-15 text-brand-primary",
  archived: "bg-text-muted/20 text-text-muted",
} as const;

export function PostRow({
  href,
  icon: Icon,
  title,
  status,
  meta,
  views,
  saves,
  conversionRate,
  shareTrigger,
}: Props) {
  const t = useTranslations("doctor.marketplace.post_row");

  return (
    <Link
      href={href}
      className="apex-card p-3 flex items-center gap-3 hover:border-brand-primary-soft-40 transition-colors"
    >
      <ApexyIconBadge icon={Icon} tone="lime" size="xs" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary truncate">{title}</p>
        <p className="text-[10px] text-text-muted">{meta}</p>
      </div>
      {(views !== undefined || saves !== undefined || conversionRate !== undefined) && (
        <div className="flex items-center gap-3 text-[10px] text-text-muted flex-shrink-0">
          {views !== undefined && (
            <span title={t("views_30d")} className="inline-flex items-center gap-1">
              <Eye className="size-3" /> {views}
            </span>
          )}
          {saves !== undefined && (
            <span title={t("saves")} className="inline-flex items-center gap-1">
              <Bookmark className="size-3" /> {saves}
            </span>
          )}
          {conversionRate !== undefined && (
            <span title={t("conversion")} className="text-brand-primary inline-flex items-center gap-1">
              <TrendingUp className="size-3" /> {conversionRate.toFixed(1).replace(".", ",")}%
            </span>
          )}
        </div>
      )}
      {shareTrigger && (
        <span
          className="flex-shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
        >
          {shareTrigger}
        </span>
      )}
      <span
        className={`text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full flex-shrink-0 ${STATUS_CLASS[status]}`}
      >
        {t(`status.${status}`)}
      </span>
    </Link>
  );
}
