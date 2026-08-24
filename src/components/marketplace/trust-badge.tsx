"use client";

// @deprecated - for doctor-level tier display, use TrustTierBadge from '@/components/trust/trust-tier-badge'.
// Kept as a binary badge for verified individual reviews.

import { useTranslations } from "next-intl";
import { ShieldCheck } from "lucide-react";

interface Props {
  size?: "sm" | "md";
}

/**
 * Badge for review-level verification.
 *
 * @deprecated For doctor-level tier display (Bronze/Silver/Gold), use `<TrustTierBadge />` from
 * '@/components/trust/trust-tier-badge'. This component remains for marking individual reviews
 * as verified.
 */
export function TrustBadge({ size = "sm" }: Props) {
  const t = useTranslations("doctor.marketplace.trust_badge");

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-green-500/10 text-green-400 border border-green-500/30 font-medium ${
        size === "md" ? "px-2.5 py-1 text-[10px]" : "px-2 py-0.5 text-[9px]"
      }`}
      title={t("title")}
    >
      <ShieldCheck size={size === "md" ? 11 : 9} />
      {t("label")}
    </span>
  );
}
