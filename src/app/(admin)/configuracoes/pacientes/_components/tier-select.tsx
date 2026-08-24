"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Tier } from "@/lib/tiers";

export function TierSelect({
  patientId,
  current,
}: {
  patientId: string;
  current: Tier;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [value, setValue] = useState<Tier>(current);

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as Tier;
    setValue(next);
    startTransition(async () => {
      const res = await fetch("/api/admin/set-tier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patient_id: patientId, to_tier: next }),
      });
      if (!res.ok) {
        setValue(current);
        alert("Erro ao atualizar tier");
      } else {
        router.refresh();
      }
    });
  }

  return (
    <select
      value={value}
      onChange={handleChange}
      disabled={isPending}
      className="bg-app-bg2 border border-border-subtle rounded-input px-2 py-1 text-xs text-text-primary disabled:opacity-60"
    >
      <option value="free">Free</option>
      <option value="pro">Pro</option>
      <option value="master">Master</option>
    </select>
  );
}
