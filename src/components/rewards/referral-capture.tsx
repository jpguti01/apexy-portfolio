"use client";

import { useEffect } from "react";

/**
 * Componente client invisível — captura `?ref=APEX-CODE` da URL e POSTA
 * pra `/api/rewards/referral/capture`, que seta cookie httpOnly de 90 dias.
 *
 * Plug em layouts de páginas públicas (landing, /nutricionistas, etc) onde
 * visitantes anônimos chegam via link compartilhado por nutri.
 *
 * Sem-op se:
 *  - Não há `?ref` na URL
 *  - Código não bate o regex /^APEX-[A-Z0-9]{4,16}$/
 *  - Já temos o cookie (rejeitado server-side, mas evitamos request inútil)
 */
export function ReferralCapture() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("ref")?.trim().toUpperCase();
    if (!code) return;
    if (!/^APEX-[A-Z0-9]{4,16}$/.test(code)) return;

    fetch("/api/rewards/referral/capture", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code }),
      credentials: "same-origin",
    }).catch(() => {
      // Best-effort: tracking falhar não deve quebrar landing.
    });
  }, []);

  return null;
}
