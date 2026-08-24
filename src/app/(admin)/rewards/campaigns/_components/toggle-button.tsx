"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function CampaignToggleButton({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/rewards/campaigns/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ active: !active }),
      });
      if (res.ok) router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className="text-[11px] font-semibold rounded-input px-3 py-1.5 border border-[var(--color-border)] hover:border-[var(--color-border-mid)] text-text-primary transition-colors disabled:opacity-50"
    >
      {loading ? (
        <span className="inline-flex items-center gap-1.5">
          <Loader2 size={11} className="animate-spin" />
          ...
        </span>
      ) : active ? "Pausar" : "Ativar"}
    </button>
  );
}
