"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";

interface Props {
  reviewId: string;
  onClose: () => void;
}

export function ReviewReportModal({ reviewId, onClose }: Props) {
  const t = useTranslations("doctor.marketplace.public_review_report");
  const reasons = [
    { value: "spam", label: t("reasons.spam") },
    { value: "offensive", label: t("reasons.offensive") },
    { value: "personal_info", label: t("reasons.personal_info") },
    { value: "fake", label: t("reasons.fake") },
    { value: "other", label: t("reasons.other") },
  ];
  const [selected, setSelected] = useState(reasons[0].value);
  const [extra, setExtra] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const fullReason = `[${selected}] ${extra}`.trim();
  const valid = fullReason.length >= 10 && fullReason.length <= 500;

  async function submit() {
    setSubmitting(true);
    setError(null);
    const res = await fetch(`/api/reviews/${reviewId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: fullReason }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError((json as { error?: string }).error ?? t("errors.send"));
      return;
    }
    setDone(true);
    setTimeout(onClose, 1500);
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-card border border-[var(--color-border)] p-5 max-w-md w-[92%]"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-syne text-base font-extrabold text-text-primary">{t("title")}</h3>
        {done ? (
          <p className="text-sm text-brand-primary mt-3">{t("success")}</p>
        ) : (
          <>
            <p className="text-xs text-text-muted mt-1 mb-3">
              {t("description")}
            </p>
            <div className="space-y-1.5 mb-3">
              {reasons.map((r) => (
                <label key={r.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="reason"
                    value={r.value}
                    checked={selected === r.value}
                    onChange={() => setSelected(r.value)}
                    className="accent-brand-primary"
                  />
                  <span className="text-sm text-text-primary">{r.label}</span>
                </label>
              ))}
            </div>
            <textarea
              rows={3}
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              maxLength={400}
              placeholder={t("placeholder")}
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm resize-y"
            />
            {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
            <div className="flex gap-2 mt-4 justify-end">
              <button
                onClick={onClose}
                disabled={submitting}
                className="px-3 py-1.5 text-xs text-text-muted hover:text-text-primary"
              >
                {t("cancel")}
              </button>
              <button
                onClick={submit}
                disabled={submitting || !valid}
                className="px-4 py-1.5 rounded-input bg-brand-primary text-on-primary text-xs font-medium disabled:opacity-50"
              >
                {submitting ? t("sending") : t("submit")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
