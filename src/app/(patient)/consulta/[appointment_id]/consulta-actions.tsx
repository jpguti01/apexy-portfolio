"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  appointmentId: string;
  status: string;
  canCancel: boolean;
}

export function ConsultaActions({ appointmentId, status, canCancel }: Props) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/appointments/${appointmentId}/cancel`, { method: "POST" });
    setLoading(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError((json as { error?: string }).error ?? "Falha ao cancelar.");
      return;
    }
    router.push("/hoje");
    router.refresh();
  }

  if (status === "cancelled") {
    return (
      <p className="text-center text-xs text-text-muted">
        Esta consulta foi cancelada.
      </p>
    );
  }

  if (!canCancel) return null;

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        className="w-full rounded-input border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-400 hover:bg-red-500/20"
      >
        Cancelar consulta
      </button>
    );
  }

  return (
    <div className="space-y-3 rounded-card border border-red-500/30 bg-red-500/[0.05] p-4">
      <p className="text-sm text-text-primary">Tem certeza que quer cancelar?</p>
      <p className="text-xs text-text-muted">
        Esta ação libera o horário pra outros pacientes. Se você já pagou, entre em contato com o suporte para reembolso.
      </p>
      {error && <p className="text-xs text-red-400">{error}</p>}
      <div className="flex gap-2">
        <button
          onClick={() => setConfirming(false)}
          disabled={loading}
          className="flex-1 rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-4 py-2 text-sm text-text-primary disabled:opacity-50"
        >
          Voltar
        </button>
        <button
          onClick={cancel}
          disabled={loading}
          className="flex-1 rounded-input bg-red-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {loading ? "Cancelando..." : "Sim, cancelar"}
        </button>
      </div>
    </div>
  );
}
