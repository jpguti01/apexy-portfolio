"use client";
import { useEffect } from "react";
import { ACQUISITION_COOKIE, ACQUISITION_TTL_SECONDS } from "@/lib/marketplace/attribution";

/** Seta o cookie acq=marketplace no primeiro touch. Nao sobrescreve se ja existe. */
export function AttributionMarker() {
  useEffect(() => {
    const has = document.cookie.split("; ").some((c) => c.startsWith(`${ACQUISITION_COOKIE}=`));
    if (has) return;
    document.cookie = [
      `${ACQUISITION_COOKIE}=marketplace`,
      `Max-Age=${ACQUISITION_TTL_SECONDS}`,
      "Path=/",
      "SameSite=Lax",
      ...(location.protocol === "https:" ? ["Secure"] : []),
    ].join("; ");
  }, []);
  return null;
}
