"use client";

import { useState } from "react";
import { Loader2, Mail } from "lucide-react";

export function CampaignNotifyButton({ campaignId, alreadyNotified }: { campaignId: string; alreadyNotified: boolean }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ sent: number; total: number; capped?: boolean } | null>(null);

  async function notify() {
    if (!confirm("Enviar e-mail pra todos os doctors enrolled? Cap de 100/execução.")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/rewards/campaigns/${campaignId}/notify`, { method: "POST" });
      const json = await res.json();
      if (res.ok) {
        setResult({ sent: json.sent, total: json.total, capped: json.capped });
      } else {
        alert(`Falha: ${json.error ?? "erro desconhecido"}`);
      }
    } catch (e) {
      alert(`Erro de rede: ${e instanceof Error ? e.message : "?"}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={notify}
        disabled={loading}
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold rounded-input px-3 py-1.5 border border-[var(--color-border)] hover:border-[var(--color-border-mid)] text-text-primary transition-colors disabled:opacity-50"
        title={alreadyNotified ? "Já notificado anteriormente — re-envia pra todos" : "Enviar e-mail de lançamento"}
      >
        {loading ? <Loader2 size={11} className="animate-spin" /> : <Mail size={11} />}
        Notificar doctors
      </button>
      {result && (
        <span className="text-[11px] text-brand-primary">
          {result.sent}/{result.total} enviados{result.capped && " (cap 100)"}
        </span>
      )}
    </div>
  );
}
