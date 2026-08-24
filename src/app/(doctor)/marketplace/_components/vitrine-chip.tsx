"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Check, Copy, ExternalLink, Eye, EyeOff } from "lucide-react";

interface Props {
  publicSlug: string | null;
  isListed: boolean;
  onToggleListed?: (next: boolean) => Promise<void>;
}

export function VitrineChip({ publicSlug, isListed, onToggleListed }: Props) {
  const t = useTranslations("doctor.marketplace.vitrine_chip");
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);
  const [listed, setListed] = useState(isListed);

  const url = publicSlug ? `apexy.app/nutricionistas/${publicSlug}` : null;
  const fullUrl = publicSlug ? `https://apexy.app/nutricionistas/${publicSlug}` : null;

  const copy = async () => {
    if (!fullUrl) return;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const toggle = async () => {
    if (!onToggleListed || pending) return;
    setPending(true);
    const next = !listed;
    try {
      await onToggleListed(next);
      setListed(next);
    } catch {
      // The UI rolls back silently if the optimistic toggle fails.
    } finally {
      setPending(false);
    }
  };

  if (!publicSlug) {
    return (
      <Link
        href="/preferencias"
        className="text-xs text-amber-400 hover:underline inline-flex items-center gap-1"
      >
        {t("define_link")}
      </Link>
    );
  }

  return (
    <div className="inline-flex items-center gap-1 bg-[var(--material-control)] border border-[var(--color-border)] rounded-full px-2 py-1 text-xs">
      <span className="text-text-muted truncate max-w-[180px]" title={url ?? ""}>
        {url}
      </span>
      <button
        type="button"
        onClick={copy}
        title={t("copy")}
        className="p-1 hover:text-brand-primary transition-colors"
        aria-label={t("copy_aria")}
      >
        {copied ? <Check size={12} /> : <Copy size={12} />}
      </button>
      {fullUrl && (
        <a
          href={fullUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1 hover:text-brand-primary transition-colors"
          title={t("open_new_tab")}
        >
          <ExternalLink size={12} />
        </a>
      )}
      {onToggleListed && (
        <button
          type="button"
          onClick={toggle}
          disabled={pending}
          title={listed ? t("public_title") : t("hidden_title")}
          className={`p-1 transition-colors ${listed ? "text-brand-primary" : "text-text-muted"} ${pending ? "opacity-50" : "hover:opacity-80"}`}
          aria-label={listed ? t("public_aria") : t("hidden_aria")}
        >
          {listed ? <Eye size={12} /> : <EyeOff size={12} />}
        </button>
      )}
    </div>
  );
}
