"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";

interface Props {
  planId: string;
  patientId: string;
  patientName: string;
}

export function SaveReviewButton({ planId, patientId, patientName }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);

    const res = await fetch("/api/specialist/reviews", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ planId, patientId, summary }),
    });

    setSubmitting(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Falha ao salvar revisão");
      return;
    }

    setOpen(false);
    setSummary("");
    router.refresh();
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex min-w-[160px] flex-1 items-center justify-center gap-2 rounded-full border border-purple-300/25 bg-purple-400/12 px-4 py-2.5 text-xs font-bold text-purple-200 transition-all hover:bg-purple-400/18"
      >
        <CheckCircle2 size={14} />
        Salvar revisão
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md" onClick={() => setOpen(false)}>
          <div
            className="w-full max-w-md rounded-[28px] border border-white/[0.09] bg-[linear-gradient(145deg,rgba(255,255,255,0.075),rgba(255,255,255,0.025)_48%,rgba(0,0,0,0.28))] p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-text-primary">Revisão para {patientName}</h3>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">
              Escreva um resumo curto do que mudou. Ele fica no histórico do paciente e ajuda na próxima conduta.
            </p>

            <textarea
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              maxLength={500}
              rows={4}
              placeholder="Ex: aumentei proteína no jantar e reduzi carboidrato na ceia..."
              className="mt-4 w-full rounded-2xl border border-white/10 bg-black/30 p-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted/50 focus:border-purple-300/45"
            />
            <p className="mt-1 text-[10px] text-text-muted">{summary.length}/500</p>
            {error && <p className="mt-2 text-xs text-danger">{error}</p>}

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setOpen(false)}
                disabled={submitting}
                className="flex-1 rounded-full border border-white/10 py-2.5 text-xs font-bold text-text-primary transition-colors hover:bg-white/[0.05] disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting || !summary.trim()}
                className="flex-1 rounded-full bg-brand-primary py-2.5 text-xs font-bold text-on-primary transition-opacity disabled:opacity-50"
              >
                {submitting ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 size={12} className="animate-spin" />
                    Salvando...
                  </span>
                ) : (
                  "Salvar revisão"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
