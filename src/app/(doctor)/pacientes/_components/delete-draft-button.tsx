"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";

interface Props {
  patientId: string;
  patientName: string;
}

export function DeleteDraftButton({ patientId, patientName }: Props) {
  const t = useTranslations("patient-drafts.delete");
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function doDelete() {
    setBusy(true);
    const res = await fetch(`/api/patient-drafts/${patientId}`, {
      method: "DELETE",
    });
    setBusy(false);
    if (res.ok) {
      router.push("/pacientes");
      router.refresh();
    }
  }

  return (
    <>
      <button
        onClick={() => setConfirming(true)}
        className="text-xs text-[#EF4444] hover:underline flex items-center gap-1"
      >
        <Trash2 size={12} />
        {t("menu_label")}
      </button>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-surface border border-[var(--color-border)] rounded-card p-6 max-w-sm w-full">
            <h3 className="font-syne font-bold text-text-primary mb-2">
              {t("confirm_title", { name: patientName })}
            </h3>
            <p className="text-sm text-text-muted mb-5">{t("confirm_body")}</p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirming(false)}
                className="flex-1 text-sm px-4 py-2.5 border border-[var(--color-border)] rounded-input"
              >
                {t("cancel_btn")}
              </button>
              <button
                onClick={doDelete}
                disabled={busy}
                className="flex-1 text-sm px-4 py-2.5 bg-[#EF4444] text-white rounded-input disabled:opacity-50"
              >
                {busy ? "..." : t("confirm_btn")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
