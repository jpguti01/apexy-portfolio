"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

interface Props {
  reviewId: string;
  initialText?: string;
  onCancel: () => void;
}

export function ReplyForm({ reviewId, initialText, onCancel }: Props) {
  const t = useTranslations("doctor.dashboard.reply_form");
  const router = useRouter();
  const [text, setText] = useState(initialText ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = !!initialText;

  async function submit() {
    if (text.trim().length === 0) { setError(t("errors.empty")); return; }
    setSubmitting(true);
    setError(null);
    const res = await fetch(`/api/reviews/${reviewId}/reply`, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError((json as { error?: string }).error ?? t("errors.send"));
      return;
    }
    router.refresh();
    onCancel();
  }

  async function remove() {
    setSubmitting(true);
    const res = await fetch(`/api/reviews/${reviewId}/reply`, { method: "DELETE" });
    setSubmitting(false);
    if (!res.ok) {
      setError(t("errors.remove"));
      return;
    }
    router.refresh();
    onCancel();
  }

  return (
    <div className="space-y-2">
      <textarea
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, 1000))}
        placeholder={t("placeholder")}
        className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm resize-y"
      />
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-text-muted">{text.length}/1000</span>
        <div className="flex gap-2">
          {isEdit && (
            <button
              onClick={remove}
              disabled={submitting}
              className="text-xs text-red-400 hover:text-red-300"
            >
              {t("delete")}
            </button>
          )}
          <button onClick={onCancel} disabled={submitting} className="text-xs text-text-muted hover:text-text-primary">
            {t("cancel")}
          </button>
          <button
            onClick={submit}
            disabled={submitting || text.trim().length === 0}
            className="px-3 py-1 rounded-input bg-brand-primary text-on-primary text-xs font-medium disabled:opacity-50"
          >
            {submitting ? "..." : isEdit ? t("save") : t("send")}
          </button>
        </div>
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
