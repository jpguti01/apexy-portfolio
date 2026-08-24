"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { trackEvent } from "@/lib/analytics/events";

const DISMISS_KEY = "apex.market-switch.dismissed";

const PUBLIC_BR_TO_EN: Record<string, string> = {
  "/": "/en",
  "/precos": "/en/pricing",
  "/nutricionista-online": "/en/online-nutritionist",
  "/app-de-dieta": "/en/meal-planner-app",
  "/app-de-treino": "/en/workout-app",
  "/personal-trainer-online": "/en/personal-trainer-online",
};

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const found = document.cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));
  return found ? decodeURIComponent(found.slice(name.length + 1)) : null;
}

function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

export function MarketSwitchBanner() {
  const [ready, setReady] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [pathname, setPathname] = useState("/");
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    setPathname(normalizePathname(window.location.pathname));
    setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
    const updateScrollState = () => setHasScrolled(window.scrollY > 260);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    setReady(true);
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  const target = useMemo(() => PUBLIC_BR_TO_EN[pathname], [pathname]);
  const shouldShow = useMemo(() => {
    if (!ready || dismissed || !target || !hasScrolled) return false;
    const locale = readCookie("apex.locale");
    const country = readCookie("apex.country");
    const browserLanguage = navigator.language?.toLowerCase() ?? "";
    return locale === "en" || country === "US" || browserLanguage.startsWith("en");
  }, [dismissed, hasScrolled, ready, target]);

  if (!shouldShow || !target) return null;

  return (
    <aside className="fixed inset-x-3 bottom-3 z-[80] sm:inset-x-auto sm:right-4 sm:max-w-xs">
      <div className="rounded-card border border-brand-primary-soft-30 bg-[var(--color-bg2)]/95 p-2.5 shadow-[0_18px_48px_rgba(0,0,0,0.28)] backdrop-blur-md">
        <div className="flex items-start gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="font-syne text-[13px] font-bold leading-tight text-[var(--color-text)]">
              English version available
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-muted)]">
              US copy, USD pricing and local defaults.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Link
                href={target}
                onClick={() => {
                  trackEvent("market_switch_banner_clicked", {
                    from: pathname,
                    to: target,
                    market: "US",
                  });
                }}
                className="inline-flex min-h-8 items-center rounded-pill bg-brand-primary px-3 text-[11px] font-semibold text-[var(--color-on-primary)] transition hover:opacity-90"
              >
                Open US
              </Link>
              <button
                type="button"
                className="min-h-8 rounded-pill px-2.5 text-[11px] font-semibold text-[var(--color-muted)] transition hover:text-[var(--color-text)]"
                onClick={() => {
                  trackEvent("market_switch_banner_dismissed", {
                    from: pathname,
                    to: target,
                    market: "US",
                    placement: "stay_here",
                  });
                  window.localStorage.setItem(DISMISS_KEY, "1");
                  setDismissed(true);
                }}
              >
                Stay here
              </button>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close market suggestion"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs text-[var(--color-muted)] transition hover:bg-[var(--material-control)] hover:text-[var(--color-text)]"
            onClick={() => {
              trackEvent("market_switch_banner_dismissed", {
                from: pathname,
                to: target,
                market: "US",
                placement: "close",
              });
              window.localStorage.setItem(DISMISS_KEY, "1");
              setDismissed(true);
            }}
          >
            x
          </button>
        </div>
      </div>
    </aside>
  );
}
