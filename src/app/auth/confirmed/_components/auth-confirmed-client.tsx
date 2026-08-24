"use client";

import { useEffect } from "react";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import {
  AUTH_CONFIRM_CHANNEL,
  AUTH_CONFIRM_EVENT_KEY,
  type AuthConfirmationEvent,
  safeAuthNext,
} from "@/lib/auth/confirmation-flow";

export function AuthConfirmedClient({
  next: rawNext,
  flowId: rawFlowId,
}: {
  next?: string;
  flowId?: string;
}) {
  const next = safeAuthNext(rawNext);
  const flowId = rawFlowId?.trim() ?? "";

  useEffect(() => {
    const event: AuthConfirmationEvent = {
      type: "confirmed",
      flowId,
      next,
      confirmedAt: Date.now(),
    };

    try {
      const channel = new BroadcastChannel(AUTH_CONFIRM_CHANNEL);
      channel.postMessage(event);
      channel.close();
    } catch {
      // Storage event below is the compatibility path for older browsers.
    }

    try {
      localStorage.setItem(AUTH_CONFIRM_EVENT_KEY, JSON.stringify(event));
    } catch {
      // The current tab still redirects even when browser storage is blocked.
    }

    const timeout = window.setTimeout(() => window.location.replace(next), 650);
    return () => window.clearTimeout(timeout);
  }, [flowId, next]);

  return (
    <main className="grid min-h-screen place-items-center bg-app-bg px-6">
      <section className="w-full max-w-sm text-center" aria-live="polite">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-brand-primary/30 bg-brand-primary/10 text-brand-primary">
          <CheckCircle2 size={28} />
        </span>
        <h1 className="mt-5 font-syne text-2xl font-bold text-text-primary">
          Identidade confirmada
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-text-muted">
          Seu cadastro está pronto. Estamos abrindo sua área na Apexy.
        </p>
        <LoaderCircle className="mx-auto mt-6 animate-spin text-brand-primary" size={20} />
      </section>
    </main>
  );
}
