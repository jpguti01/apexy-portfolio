"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Share2, Loader2, Check, AlertCircle, Camera, MessageSquare } from "lucide-react";
import { celebrate } from "@/lib/feedback/celebrations";

interface Props {
  initialText: string;
  initialUrl: string;
}

export function ShareLanding({ initialText, initialUrl }: Props) {
  const router = useRouter();
  const [text, setText] = useState(initialText);
  const [url] = useState(initialUrl);
  const [stage, setStage] = useState<"idle" | "logging" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  // Auto-log se ja veio texto na query
  useEffect(() => {
    if (initialText && initialText.length > 5) {
      void logMeal(initialText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function logMeal(content: string) {
    setStage("logging");
    setError(null);
    try {
      const pRes = await fetch("/api/voice/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: content }),
      });
      if (!pRes.ok) throw new Error("parse falhou");
      const { intent } = (await pRes.json()) as { intent: { intent: string } };
      if (intent.intent !== "log_meal" && intent.intent !== "log_weight" && intent.intent !== "log_workout") {
        setError("Compartilhamento não parecia ser sobre comida/treino/peso. Tenta escrever direto.");
        setStage("error");
        return;
      }
      const eRes = await fetch("/api/voice/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent, transcript: content }),
      });
      if (!eRes.ok) throw new Error("execute falhou");
      celebrate("medium");
      setStage("done");
      setTimeout(() => router.push("/hoje"), 1500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro inesperado");
      setStage("error");
    }
  }

  return (
    <div className="max-w-md mx-auto px-5 pt-10 pb-20">
      <div className="flex items-center gap-3 mb-6">
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center"
          style={{
            background:
              "linear-gradient(135deg, var(--color-primary, #d4f56a), rgb(168 85 247))",
          }}
        >
          <Share2 size={18} className="text-on-primary" />
        </div>
        <div>
          <h1 className="font-syne text-lg font-bold text-text-primary">Compartilhar com Apex</h1>
          <p className="text-xs text-text-muted">Vamos transformar isso em um log rápido.</p>
        </div>
      </div>

      {stage === "idle" && (
        <div className="space-y-3">
          <p className="text-sm text-text-muted">
            Descreva o que comeu, treinou ou pesou. Pode colar direto do que veio compartilhado.
          </p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ex: dois ovos mexidos com pão integral e café"
            rows={4}
            autoFocus
            className="w-full text-sm bg-app-bg3 border border-border-strong rounded-input p-3 outline-none focus:border-brand-primary"
          />
          {url && (
            <p className="text-[11px] text-text-muted">
              Link compartilhado: <span className="font-mono break-all">{url}</span>
            </p>
          )}
          <div className="flex gap-2">
            <button
              onClick={() => router.push("/hoje")}
              className="flex-1 text-sm rounded-input py-2.5 border border-[var(--color-border)]"
            >
              Cancelar
            </button>
            <button
              onClick={() => logMeal(text)}
              disabled={!text.trim()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 text-sm font-semibold bg-brand-primary text-on-primary rounded-input py-2.5 disabled:opacity-50"
            >
              <MessageSquare size={14} />
              Logar agora
            </button>
          </div>
          <button
            onClick={() => router.push("/nutricao/foto")}
            className="w-full inline-flex items-center justify-center gap-1.5 text-sm rounded-input py-2.5 border border-[var(--color-border)]"
          >
            <Camera size={14} />
            Logar por foto do prato
          </button>
        </div>
      )}

      {stage === "logging" && (
        <div className="text-center py-12">
          <Loader2 size={32} className="mx-auto mb-3 animate-spin text-brand-primary" />
          <p className="text-sm text-text-muted">Registrando…</p>
        </div>
      )}

      {stage === "done" && (
        <div className="text-center py-12">
          <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-brand-primary/20 flex items-center justify-center">
            <Check size={28} className="text-brand-primary" />
          </div>
          <p className="text-base font-semibold text-text-primary mb-1">Log registrado!</p>
          <p className="text-sm text-text-muted">Voltando ao /hoje…</p>
        </div>
      )}

      {stage === "error" && (
        <div className="space-y-3">
          <div
            className="rounded-md border p-3 flex items-start gap-2 text-sm"
            style={{ borderColor: "rgb(244 63 94 / 0.3)", background: "rgb(244 63 94 / 0.08)" }}
          >
            <AlertCircle size={16} className="text-danger flex-shrink-0 mt-0.5" />
            <span className="text-danger">{error}</span>
          </div>
          <button
            onClick={() => { setStage("idle"); setError(null); }}
            className="w-full text-sm rounded-input py-2.5 border border-[var(--color-border)]"
          >
            Tentar de novo
          </button>
        </div>
      )}
    </div>
  );
}
