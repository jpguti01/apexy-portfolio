"use client";

import { useState } from "react";
import { trackEvent } from "@/lib/analytics/events";

/**
 * <NewsletterSignup> — captura de email pra newsletter.
 *
 * Usar em qualquer ponto de captura (blog post, /sobre, footer, etc).
 * Variantes:
 *  - "compact": 1 linha (email + button) — pra footer, sidebar
 *  - "card": card grande com headline + descricao — pra fim de blog post
 *  - "leadmagnet": com PDF promise — pra gated content
 *
 * Source tracking: cada uso passa `source` pra atribuir conversoes.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Variant = "compact" | "card" | "leadmagnet";

type Props = {
  variant?: Variant;
  source: string;
  leadMagnet?: string;
  title?: string;
  description?: string;
  successMessage?: string;
};

export function NewsletterSignup({
  variant = "card",
  source,
  leadMagnet,
  title,
  description,
  successMessage,
}: Props) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Defaults por variant
  const computed = {
    title:
      title ??
      (leadMagnet
        ? "Quer o guia completo?"
        : variant === "compact"
          ? "Newsletter Apexy"
          : "Receba conteúdo Apexy"),
    description:
      description ??
      (leadMagnet
        ? "Recebe o PDF no email + 1 email/semana com conteúdo prático sobre saúde."
        : "1 email/semana com conteúdo prático sobre saúde, treino e nutrição. Sem spam."),
    successMessage:
      successMessage ?? (leadMagnet ? "Confere seu email — o guia já está chegando." : "Inscrito! Confere o email pra ver o welcome."),
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!EMAIL_REGEX.test(email)) {
      setErrorMsg("Email inválido");
      return;
    }

    setStatus("loading");

    try {
      const search = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name: name || undefined,
          source,
          lead_magnet: leadMagnet,
          utm_source: search?.get("utm_source") ?? undefined,
          utm_medium: search?.get("utm_medium") ?? undefined,
          utm_campaign: search?.get("utm_campaign") ?? undefined,
          referrer_url: typeof document !== "undefined" ? document.referrer : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error ?? "Erro desconhecido");
      }

      // Disparar conversao (GA4 + Meta Pixel)
      trackEvent(leadMagnet ? "lead_magnet_downloaded" : "newsletter_subscribed", {
        source,
        lead_magnet: leadMagnet,
      });

      setStatus("success");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Erro ao inscrever");
    }
  }

  // Success state
  if (status === "success") {
    return (
      <div
        className={
          variant === "compact"
            ? "rounded-2xl border border-brand-primary-soft-30 bg-brand-primary-soft-10 p-4 text-sm flex items-center gap-3"
            : "rounded-2xl border border-brand-primary-soft-30 bg-brand-primary-soft-10 p-7 text-center"
        }
      >
        <div
          className={
            variant === "compact"
              ? "size-8 rounded-full bg-brand-primary inline-flex items-center justify-center text-base shrink-0"
              : "size-12 mx-auto mb-3 rounded-full bg-brand-primary inline-flex items-center justify-center text-2xl"
          }
        >
          ✓
        </div>
        <p className={variant === "compact" ? "" : "font-syne font-bold text-lg"}>
          {computed.successMessage}
        </p>
      </div>
    );
  }

  // Compact: single-row form
  if (variant === "compact") {
    return (
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="seu@email.com"
          required
          className="flex-1 px-3 py-2.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] focus:border-brand-primary text-sm outline-none transition-colors"
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="px-5 py-2.5 rounded-lg bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm disabled:opacity-40 hover:opacity-90 transition shrink-0"
        >
          {status === "loading" ? "..." : "Inscrever"}
        </button>
        {errorMsg && (
          <p className="text-xs text-red-400 absolute mt-12">{errorMsg}</p>
        )}
      </form>
    );
  }

  // Card / Leadmagnet
  return (
    <div
      className={`rounded-3xl border p-7 md:p-10 ${
        variant === "leadmagnet"
          ? "border-brand-primary-soft-30 bg-brand-primary-soft-10"
          : "border-[var(--color-border)] bg-[var(--color-bg2)]"
      }`}
    >
      {variant === "leadmagnet" && (
        <span className="inline-block px-2.5 py-1 rounded-full bg-brand-primary text-[var(--color-on-primary)] text-[10px] font-mono uppercase tracking-wider font-bold mb-4">
          Guia grátis
        </span>
      )}
      <h3 className="font-syne text-2xl md:text-3xl font-extrabold mb-3 leading-tight">
        {computed.title}
      </h3>
      <p className="text-sm md:text-base text-[var(--color-muted)] mb-6 leading-relaxed">
        {computed.description}
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        {variant === "leadmagnet" && (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Seu primeiro nome (opcional)"
            className="w-full px-3 py-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] focus:border-brand-primary text-sm outline-none transition-colors"
          />
        )}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com"
            required
            className="flex-1 px-3 py-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] focus:border-brand-primary text-sm outline-none transition-colors"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="px-6 py-3 rounded-lg bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm disabled:opacity-40 hover:opacity-90 transition shrink-0"
          >
            {status === "loading" ? "Inscrevendo..." : leadMagnet ? "Baixar guia" : "Inscrever"}
          </button>
        </div>
        {errorMsg && (
          <p className="text-xs text-red-400 mt-2">{errorMsg}</p>
        )}
      </form>

      <p className="text-xs text-[var(--color-muted)] mt-4 leading-relaxed">
        Sem spam. Cancele a qualquer momento. Veja nossa{" "}
        <a href="/legal/privacidade" className="underline hover:text-brand-primary">
          política de privacidade
        </a>
        .
      </p>
    </div>
  );
}
