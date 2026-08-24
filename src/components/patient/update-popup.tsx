"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, X } from "lucide-react";

type Update = {
  id: string;
  title: string;
  body: string;
  badge: string | null;
  cta_label: string | null;
  cta_href: string | null;
  published_at: string;
};

const FETCH_DELAY_MS = 900;

export function UpdatePopup() {
  const router = useRouter();
  const [update, setUpdate] = useState<Update | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const markSeen = useCallback(async () => {
    try {
      await fetch("/api/updates/seen", { method: "POST" });
    } catch {
      // A failed acknowledgement only means the popup may appear again.
    }
  }, []);

  const dismiss = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    await markSeen();
    setOpen(false);
    setBusy(false);
  }, [busy, markSeen]);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/updates/latest", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && json?.update) {
          setUpdate(json.update as Update);
          setOpen(true);
        }
      } catch {
        // silencioso: não-bloqueante
      }
    }, FETCH_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, dismiss]);

  async function handleCta() {
    if (!update?.cta_href || busy) return;
    setBusy(true);
    await markSeen();
    setOpen(false);
    const href = update.cta_href;
    if (href.startsWith("http://") || href.startsWith("https://")) {
      window.location.href = href;
    } else {
      router.push(href);
    }
  }

  if (!open || !update) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={dismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-md bg-app-bg border border-border-subtle rounded-t-2xl md:rounded-cardLg p-6 max-h-[92dvh] overflow-y-auto"
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-primary to-[#9cc84a] flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            {update.badge && (
              <span className="text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-brand-primary/15 text-brand-primary">
                {update.badge}
              </span>
            )}
          </div>
          <button
            onClick={dismiss}
            aria-label="Fechar"
            disabled={busy}
            className="p-2 -m-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-[var(--material-active)] transition-colors disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <h2 className="font-syne text-xl font-extrabold text-text-primary mb-2 leading-tight">
          {update.title}
        </h2>
        <p className="text-sm text-text-muted leading-relaxed whitespace-pre-wrap mb-6">
          {update.body}
        </p>

        <div className="flex flex-col-reverse sm:flex-row gap-2">
          <button
            onClick={dismiss}
            disabled={busy}
            className="flex-1 py-3 rounded-cardLg border border-border-subtle text-sm font-semibold text-text-muted hover:text-text-primary hover:border-white/15 transition-colors disabled:opacity-50"
          >
            Depois
          </button>
          {update.cta_href && (
            <button
              onClick={handleCta}
              disabled={busy}
              className="flex-1 py-3 rounded-cardLg bg-brand-primary text-on-primary font-semibold disabled:opacity-60"
            >
              {update.cta_label ?? "Ver agora"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
