/**
 * Eventos de conversao Apexy — fonte unica de verdade.
 *
 * Quando o usuario performa uma acao significativa, chamamos
 * trackEvent(...) que dispara em paralelo pra:
 *  - Google Analytics 4 (via gtag)
 *  - Meta Pixel (via fbq)
 *
 * Por que helper central:
 *  Sem ele, cada componente teria que conhecer GA4 + Pixel + suas
 *  conventions. Com ele, componentes so chamam trackEvent('signup_started'),
 *  e a logica de mapping pra GA4/Pixel fica centralizada aqui.
 *
 * Configuracao via env vars:
 *  - NEXT_PUBLIC_GA_MEASUREMENT_ID (formato G-XXXXXXXXXX)
 *  - NEXT_PUBLIC_META_PIXEL_ID (formato 1234567890123456)
 *
 * Quando vazio, no-op silencioso. Permite desabilitar em dev/preview
 * sem tocar codigo.
 */

declare global {
  interface Window {
    gtag?: (command: string, ...args: unknown[]) => void;
    fbq?: (command: string, ...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

/**
 * Catalogo de eventos da plataforma. Mantenha sincronizado com Goals
 * configurados em GA4 e Custom Conversions no Facebook Ads Manager.
 *
 * NAMING: snake_case. Eventos importantes pro funnel:
 */
export const APEXY_EVENTS = {
  // ── Aquisicao ────────────────────────────────────────────────────────────
  page_view_landing: "page_view_landing",
  doctor_lead_form_start: "doctor_lead_form_start",
  doctor_lead_form_complete: "doctor_lead_form_complete", // CONVERSAO B2B
  newsletter_subscribed: "newsletter_subscribed", // CONVERSAO demand
  lead_magnet_downloaded: "lead_magnet_downloaded",
  seo_market_cta_clicked: "seo_market_cta_clicked",
  seo_roi_calculator_used: "seo_roi_calculator_used",
  seo_roi_estimate_requested: "seo_roi_estimate_requested",
  market_switch_banner_clicked: "market_switch_banner_clicked",
  market_switch_banner_dismissed: "market_switch_banner_dismissed",

  // ── Conversao paciente ───────────────────────────────────────────────────
  signup_started: "signup_started",
  signup_completed: "signup_completed", // CONVERSAO patient
  appointment_search: "appointment_search",
  doctor_profile_viewed: "doctor_profile_viewed",
  appointment_clicked: "appointment_clicked",
  appointment_booked: "appointment_booked", // CONVERSAO booking
  appointment_paid: "appointment_paid", // CONVERSAO revenue

  // ── Engajamento ──────────────────────────────────────────────────────────
  blog_post_read: "blog_post_read",
  voice_command_used: "voice_command_used",
  share_clicked: "share_clicked",
} as const;

export type ApexyEventName = keyof typeof APEXY_EVENTS;

type EventParams = Record<string, string | number | boolean | undefined>;

/**
 * Mapeamento pra Meta Standard Events (https://developers.facebook.com/docs/meta-pixel/reference)
 * Eventos nao mapeados sao enviados como CustomEvent.
 */
const META_STANDARD_MAP: Partial<Record<ApexyEventName, string>> = {
  doctor_lead_form_complete: "Lead",
  seo_roi_estimate_requested: "Lead",
  newsletter_subscribed: "Subscribe",
  lead_magnet_downloaded: "Lead",
  signup_completed: "CompleteRegistration",
  appointment_booked: "Schedule",
  appointment_paid: "Purchase",
  doctor_profile_viewed: "ViewContent",
  appointment_search: "Search",
  share_clicked: "Contact",
};

/**
 * Dispara evento de conversao pra GA4 + Meta Pixel em paralelo.
 *
 * Best-effort: erros silenciosos (analytics nunca deve quebrar UX).
 * Server-side rendering safe: checa window antes de qualquer call.
 *
 * @example
 *   trackEvent('newsletter_subscribed', { source: 'blog-post:slug' });
 *   trackEvent('appointment_paid', { value: 150, currency: 'BRL' });
 */
export function trackEvent(name: ApexyEventName, params: EventParams = {}) {
  if (typeof window === "undefined") return;

  const cleaned = cleanParams(params);

  // GA4 via gtag
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, cleaned);
    }
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[analytics] gtag failed:", err);
    }
  }

  // Meta Pixel via fbq
  try {
    if (typeof window.fbq === "function") {
      const metaEvent = META_STANDARD_MAP[name];
      if (metaEvent) {
        window.fbq("track", metaEvent, cleaned);
      } else {
        window.fbq("trackCustom", name, cleaned);
      }
    }
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[analytics] fbq failed:", err);
    }
  }

  // Apexy first-party analytics. Disabled by default to keep previews quiet.
  if (process.env.NEXT_PUBLIC_TELEMETRY_ENABLED === "1") {
    trackFirstPartyEvent(name, cleaned);
  }
}

/**
 * Remove undefined values do params (gtag e fbq podem ter comportamento
 * inconsistente com undefined).
 */
function cleanParams(params: EventParams): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) cleaned[k] = v;
  }
  return cleaned;
}

function trackFirstPartyEvent(name: ApexyEventName, params: Record<string, unknown>) {
  try {
    const body = JSON.stringify({
      name,
      props: params,
      source: "client",
      context: {
        pathname: window.location.pathname,
        search: window.location.search || undefined,
      },
    });

    if (typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/analytics/event", blob)) return;
    }

    void fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[analytics] first-party tracking failed:", err);
    }
  }
}
