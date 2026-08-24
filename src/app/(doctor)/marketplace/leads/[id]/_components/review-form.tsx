"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, X } from "lucide-react";

interface Props {
  sessionId: string;
}

export function ReviewForm({ sessionId }: Props) {
  const router = useRouter();
  const t = useTranslations("doctor.marketplace.lead_review_form");
  const [decision, setDecision] = useState<"approved" | "rejected" | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!decision) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/tbyb/review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          decision,
          doctor_note: note.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "failed");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("errors.send"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="apex-card p-4 space-y-3">
      <h3 className="text-sm font-semibold">{t("title")}</h3>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setDecision("approved")}
          className={`text-sm py-2 rounded-full inline-flex items-center justify-center gap-1.5 transition-colors ${
            decision === "approved"
              ? "bg-brand-primary text-bg-app font-medium"
              : "border border-[var(--color-border)] text-text-muted"
          }`}
        >
          <Check size={14} /> {t("approve")}
        </button>
        <button
          type="button"
          onClick={() => setDecision("rejected")}
          className={`text-sm py-2 rounded-full inline-flex items-center justify-center gap-1.5 transition-colors ${
            decision === "rejected"
              ? "bg-red-500 text-white font-medium"
              : "border border-[var(--color-border)] text-text-muted"
          }`}
        >
          <X size={14} /> {t("reject")}
        </button>
      </div>

      {decision && (
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={decision === "approved" ? t("approve_placeholder") : t("reject_placeholder")}
          rows={3}
          maxLength={1000}
          className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
        />
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}

      <button
        type="button"
        onClick={submit}
        disabled={!decision || busy}
        className="w-full text-sm py-2.5 rounded-full bg-brand-primary text-bg-app font-medium disabled:opacity-50"
      >
        {busy ? t("sending") : t("submit")}
      </button>
    </section>
  );
}
