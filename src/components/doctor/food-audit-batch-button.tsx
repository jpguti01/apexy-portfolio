"use client";

import { useState, useTransition } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { runAiBatchNow } from "@/app/(doctor)/alimentos/revisao/actions";

/**
 * Botão admin pra disparar 1 batch de auditoria IA agora (até 10 itens).
 * Útil pra ver resultado sem esperar o cron das 02:00 UTC.
 */
export function FoodAuditBatchButton() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<string | null>(null);

  function handleClick() {
    if (!confirm("Disparar auditoria IA em até 10 itens da fila agora?\n\nIsso vai chamar a API do Claude (custo ~$0.14) e levar ~30s.")) return;
    setResult(null);
    startTransition(async () => {
      const r = await runAiBatchNow(10);
      if (r.ok) {
        setResult(`✓ ${r.processed ?? 0} processados (${r.flag_name ?? 0} nome · ${r.flag_macros ?? 0} macros · ${r.informational ?? 0} ok)`);
        setTimeout(() => window.location.reload(), 1800);
      } else {
        setResult(`✕ ${r.error ?? "falha"}`);
      }
    });
  }

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium rounded-input px-3 py-1.5 border border-purple-400/40 bg-purple-400/10 hover:bg-purple-400/15 text-purple-300 transition-colors disabled:opacity-60"
      >
        {pending ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
        {pending ? "Auditando 10…" : "Auditar 10 com IA agora"}
      </button>
      {result && (
        <span className="text-[10px] text-text-muted truncate max-w-[300px]" title={result}>
          {result}
        </span>
      )}
    </div>
  );
}
