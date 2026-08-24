"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  reportId: string;
}

export function ReviewReportActions({ reportId }: Props) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function resolve(action: "dismiss" | "hide") {
    setSubmitting(true);
    setError(null);
    const res = await fetch(`/api/admin/review-reports/${reportId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError((json as { error?: string }).error ?? "Falha ao resolver");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={() => resolve("dismiss")}
        disabled={submitting}
        className="px-3 py-1.5 text-xs rounded-input border border-[var(--color-border)] bg-[var(--material-control)] text-text-primary disabled:opacity-50"
      >
        Manter review
      </button>
      <button
        onClick={() => resolve("hide")}
        disabled={submitting}
        className="px-3 py-1.5 text-xs rounded-input bg-red-500/15 border border-red-500/40 text-red-400 disabled:opacity-50"
      >
        Esconder review
      </button>
      {error && <p className="text-xs text-red-400 ml-2">{error}</p>}
    </div>
  );
}
