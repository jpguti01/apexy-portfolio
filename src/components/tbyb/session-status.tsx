"use client";

import { useTranslations } from "next-intl";
import { Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import type { TbybStatus } from "@/lib/marketplace/tbyb";

interface Props {
  status: TbybStatus;
}

const CONFIG: Record<TbybStatus, { Icon: typeof Clock; color: string }> = {
  active: { Icon: Clock, color: "text-brand-primary" },
  review: { Icon: Loader2, color: "text-amber-400" },
  approved: { Icon: CheckCircle2, color: "text-green-400" },
  rejected: { Icon: XCircle, color: "text-red-400" },
  expired: { Icon: XCircle, color: "text-text-muted" },
};

export function SessionStatus({ status }: Props) {
  const t = useTranslations("doctor.marketplace.session_status");
  const c = CONFIG[status];
  const Icon = c.Icon;
  const animate = status === "review" ? "animate-spin" : "";

  return (
    <div className="inline-flex items-center gap-1.5 text-xs font-medium">
      <Icon size={12} className={`${c.color} ${animate}`} />
      <span className={c.color}>{t(status)}</span>
    </div>
  );
}
