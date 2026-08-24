"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, MessageCircle, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { buildWhatsappShareUrl } from "@/lib/invitations/templates";

interface Props {
  patientId: string;
  patientName: string;
  patientPhone: string | null;
  inviteState: "active" | "expired" | "none";
  createdAt: string | null;
  doctorName: string;
  doctorSpecialty: string;
}

function daysAgo(iso: string): number {
  return Math.floor(
    (Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24),
  );
}

export function DraftBanner(props: Props) {
  const t = useTranslations("patient-drafts.banner");
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);
  const [currentState, setCurrentState] = useState<"active" | "expired" | "none">(
    props.inviteState,
  );

  async function copyLink() {
    if (!currentUrl) return;
    await navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function openWhatsapp() {
    if (!props.patientPhone || !currentUrl) return;
    const url = buildWhatsappShareUrl({
      phone: props.patientPhone,
      patientName: props.patientName,
      doctorName: props.doctorName,
      specialty: props.doctorSpecialty,
      inviteUrl: currentUrl,
    });
    window.open(url, "_blank");
  }

  async function regenerate() {
    setRegenerating(true);
    const res = await fetch(
      `/api/patient-drafts/${props.patientId}/regenerate-invite`,
      { method: "POST" },
    );
    const json = await res.json();
    setRegenerating(false);
    if (res.ok && json.invite_url) {
      setCurrentUrl(json.invite_url);
      setCurrentState("active");
      router.refresh();
    }
  }

  const isExpired = currentState === "expired" || currentState === "none";
  const ageInDays =
    currentState === "active" && props.createdAt
      ? daysAgo(props.createdAt)
      : null;

  return (
    <div
      className={`rounded-card border p-4 ${
        isExpired
          ? "bg-amber-500/5 border-amber-500/30"
          : "bg-brand-primary/5 border-brand-primary/30"
      }`}
    >
      <p
        className={`text-sm font-semibold ${
          isExpired ? "text-amber-500" : "text-brand-primary"
        }`}
      >
        {isExpired ? t("title_expired") : t("title_active")}
        {ageInDays !== null && (
          <span className="text-text-muted font-normal ml-2 text-xs">
            há {ageInDays}d
          </span>
        )}
      </p>

      <div className="mt-2 flex items-center gap-2 flex-wrap">
        {currentUrl ? (
          <>
            <code className="text-xs font-mono bg-app-bg2 border border-[var(--color-border)] px-2 py-1 rounded truncate max-w-[260px]">
              {currentUrl}
            </code>
            <button
              onClick={copyLink}
              className="text-xs px-2 py-1 bg-app-bg2 border border-[var(--color-border)] rounded flex items-center gap-1"
              aria-label={t("btn_copy")}
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? t("copied") : t("btn_copy")}
            </button>
            {props.patientPhone && (
              <button
                onClick={openWhatsapp}
                className="text-xs px-2 py-1 bg-[#25D366]/10 border border-[#25D366]/30 text-[#25D366] rounded flex items-center gap-1"
              >
                <MessageCircle size={12} /> {t("btn_whatsapp")}
              </button>
            )}
          </>
        ) : (
          <p className="text-xs text-text-muted">
            Gere um link novo pra compartilhar com a paciente.
          </p>
        )}
        <button
          onClick={regenerate}
          disabled={regenerating}
          className="text-xs px-2 py-1 bg-app-bg2 border border-[var(--color-border)] rounded flex items-center gap-1 disabled:opacity-50"
        >
          <RefreshCw size={12} className={regenerating ? "animate-spin" : ""} />{" "}
          {t("btn_regenerate")}
        </button>
      </div>
    </div>
  );
}
