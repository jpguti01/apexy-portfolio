"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Mic, MicOff, Loader2, Check, X, Undo2, AlertCircle } from "lucide-react";
import { useVoiceCapture } from "@/lib/voice/use-voice-capture";
import { type VoiceIntent, summarizeIntent } from "@/lib/voice/parse-intent";
import { VoiceHelpModal, useFirstTimeVoiceHelp } from "./voice-help-modal";
import { VoiceWaveform } from "./voice-waveform";
import { speak } from "@/lib/voice/tts";
import { celebrate } from "@/lib/feedback/celebrations";

const CONFIDENCE_CONFIRM_THRESHOLD = 0.6;

interface VoiceFabProps {
  /** Pra esconder em rotas onde não faz sentido (ex: settings) */
  hidden?: boolean;
}

interface FlowState {
  stage: "transcribing" | "parsing" | "confirming" | "executing" | "done" | "error";
  transcript?: string;
  intent?: VoiceIntent;
  summary?: string;
  undoToken?: string;
  errorMsg?: string;
}

const FLOW_DISMISS_MS = 5000;
const UNDO_WINDOW_MS = 30000;

export function VoiceFab({ hidden }: VoiceFabProps) {
  const [mounted, setMounted] = useState(false);
  const [flow, setFlow] = useState<FlowState | null>(null);
  const [undoExpiresAt, setUndoExpiresAt] = useState<number | null>(null);
  const { showHelp, markSeen } = useFirstTimeVoiceHelp();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auto-dismiss bem-sucedido em FLOW_DISMISS_MS
  useEffect(() => {
    if (flow?.stage === "done") {
      const t = setTimeout(() => setFlow(null), FLOW_DISMISS_MS);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [flow?.stage]);

  // Undo expiry tick
  useEffect(() => {
    if (!undoExpiresAt) return undefined;
    const t = setInterval(() => {
      if (Date.now() > undoExpiresAt) setUndoExpiresAt(null);
    }, 1000);
    return () => clearInterval(t);
  }, [undoExpiresAt]);

  const { state, durationSec, levelHistory, start, stop } = useVoiceCapture({
    minDurationSec: 0.8,
    maxDurationSec: 30,
    onComplete: async (blob) => {
      setFlow({ stage: "transcribing" });

      // 1. Transcribe
      const fd = new FormData();
      fd.append("audio", blob, "voice.webm");
      const tRes = await fetch("/api/voice/transcribe", { method: "POST", body: fd });
      if (!tRes.ok) {
        const err = await tRes.json().catch(() => ({}));
        setFlow({ stage: "error", errorMsg: `Transcrição falhou: ${err.error ?? tRes.status}` });
        return;
      }
      const { transcript } = (await tRes.json()) as { transcript: string };
      setFlow({ stage: "parsing", transcript });

      // 2. Parse
      const pRes = await fetch("/api/voice/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      if (!pRes.ok) {
        const err = await pRes.json().catch(() => ({}));
        setFlow({ stage: "error", transcript, errorMsg: `Não entendi: ${err.error ?? "tente reformular"}` });
        return;
      }
      const { intent } = (await pRes.json()) as { intent: VoiceIntent };

      if (intent.intent === "unknown") {
        setFlow({ stage: "error", transcript, errorMsg: intent.reason });
        return;
      }

      // Confidence gate: se Apex tá inseguro, pede confirmação humana antes
      // de gravar no DB. Previne logs errados em transcripts ambíguos.
      if (intent.confidence < CONFIDENCE_CONFIRM_THRESHOLD) {
        setFlow({
          stage: "confirming",
          transcript,
          intent,
          summary: summarizeIntent(intent),
        });
        return;
      }

      await executeIntent(transcript, intent);
    },
    onError: (msg) => setFlow({ stage: "error", errorMsg: msg }),
  });

  async function executeIntent(transcript: string, intent: VoiceIntent) {
    setFlow({ stage: "executing", transcript, intent });

    const eRes = await fetch("/api/voice/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent, transcript }),
    });
    if (!eRes.ok) {
      const err = await eRes.json().catch(() => ({}));
      setFlow({
        stage: "error",
        transcript,
        intent,
        errorMsg: `Falha ao registrar: ${err.detail ?? err.error ?? eRes.status}`,
      });
      return;
    }

    const result = (await eRes.json()) as {
      summary: string;
      undoToken?: string;
      action?: string;
      target?: string;
      payload?: { action: string; presetId?: string; panelId?: string };
    };
    setFlow({ stage: "done", transcript, intent, summary: result.summary, undoToken: result.undoToken });
    if (result.undoToken) setUndoExpiresAt(Date.now() + UNDO_WINDOW_MS);
    if (result.summary) speak(result.summary);
    celebrate("small");

    if (result.action === "navigate" && result.target) {
      setTimeout(() => { window.location.href = result.target ?? "/"; }, 800);
    }

    // Voice-driven layout customization — VoiceCustomizeListener no /hoje
    // captura esse event e aplica via EditModeProvider.
    if (result.action === "customize_layout" && result.payload) {
      window.dispatchEvent(
        new CustomEvent("apex:voice:customize-layout", { detail: result.payload }),
      );
      // Navigate pro /hoje se não estiver lá (listener só monta dentro do shell)
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/hoje")) {
        setTimeout(() => { window.location.href = result.target ?? "/hoje"; }, 600);
      }
    }
  }

  async function handleConfirmExecute() {
    if (flow?.stage !== "confirming" || !flow.intent || !flow.transcript) return;
    await executeIntent(flow.transcript, flow.intent);
  }

  function handleCancelExecute() {
    setFlow(null);
  }

  async function handleUndo() {
    if (!flow?.undoToken) return;
    await fetch(`/api/voice/execute?undo=${encodeURIComponent(flow.undoToken)}`, { method: "DELETE" });
    setFlow(null);
    setUndoExpiresAt(null);
  }

  const isRecording = state === "recording";
  const isBusy = state === "processing" || state === "requesting_permission" || (flow !== null && flow.stage !== "done" && flow.stage !== "error");

  function handleFabClick() {
    if (isRecording) stop();
    else if (!isBusy) void start();
  }

  if (hidden) return null;

  const fab = (
    <>
      {/* Help (?) e TTS toggle (volume) ficavam aqui acima do FAB principal,
          mas pollutavam visualmente o cluster. Help vira auto via useFirstTimeVoiceHelp
          (mostra modal no primeiro uso); toggle TTS migrou pra /conta/preferencias
          (seção "Leitura por voz") - configuração rara, ñ precisa estar sempre visível. */}

    <button
      type="button"
      onClick={handleFabClick}
      disabled={isBusy && !isRecording}
      aria-label={isRecording ? "Parar gravação" : "Falar com Apex"}
      className="fixed bottom-[10rem] right-4 md:right-6 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-transform active:scale-95 disabled:opacity-60"
      style={{
        background: isRecording
          ? "linear-gradient(135deg, rgb(244 63 94), rgb(220 38 127))"
          : "linear-gradient(135deg, var(--color-primary, #d4f56a), rgb(168 85 247))",
        zIndex: 50,
      }}
    >
      {state === "processing" || flow?.stage === "transcribing" || flow?.stage === "parsing" || flow?.stage === "executing" ? (
        <Loader2 size={22} className="animate-spin text-on-primary" />
      ) : state === "done" ? (
        <Check size={24} className="text-on-primary" />
      ) : state === "error" ? (
        <AlertCircle size={22} className="text-on-primary" />
      ) : isRecording ? (
        <MicOff size={22} className="text-white" />
      ) : (
        <Mic size={22} className="text-on-primary" />
      )}

      {isRecording && (
        <>
          <span className="absolute inset-0 rounded-full border-2 border-white/60 animate-ping" />
          <div
            className="absolute -top-2 right-full mr-3 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-sm whitespace-nowrap"
            style={{ pointerEvents: "none" }}
          >
            <VoiceWaveform levels={levelHistory} width={120} height={24} />
            <span className="text-[11px] text-white font-semibold tabular-nums">
              {durationSec.toFixed(1)}s
            </span>
          </div>
        </>
      )}
    </button>
    </>
  );

  const modal = flow && mounted ? createPortal(
    <div
      className="fixed inset-x-0 bottom-0 z-[60] p-4 md:max-w-md md:left-auto md:right-6 md:bottom-24 pointer-events-none"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" }}
    >
      <div
        className="rounded-card border shadow-2xl p-4 pointer-events-auto"
        style={{
          background: "var(--color-bg2, #1a1a1f)",
          borderColor: "var(--color-border, #2a2a30)",
          color: "var(--color-text, #ededee)",
        }}
      >
        {/* Status header */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-xs">
            {flow.stage === "transcribing" && <><Loader2 size={12} className="animate-spin" /> Transcrevendo…</>}
            {flow.stage === "parsing" && <><Loader2 size={12} className="animate-spin" /> Entendendo…</>}
            {flow.stage === "confirming" && <><AlertCircle size={14} className="text-amber-400" /> <span className="text-amber-400 font-medium">É isso mesmo?</span></>}
            {flow.stage === "executing" && <><Loader2 size={12} className="animate-spin" /> Registrando…</>}
            {flow.stage === "done" && <><Check size={14} className="text-brand-primary" /> <span className="text-brand-primary font-medium">Pronto</span></>}
            {flow.stage === "error" && <><AlertCircle size={14} className="text-danger" /> <span className="text-danger font-medium">Não deu</span></>}
          </div>
          <button
            onClick={() => { setFlow(null); setUndoExpiresAt(null); }}
            className="text-text-muted hover:text-text-primary"
            aria-label="Fechar"
          >
            <X size={14} />
          </button>
        </div>

        {/* Transcript */}
        {flow.transcript && (
          <p className="text-[11px] text-text-muted italic mb-2 line-clamp-2">
            &quot;{flow.transcript}&quot;
          </p>
        )}

        {/* Summary */}
        {flow.summary && flow.stage === "done" && (
          <p className="text-sm text-text-primary font-medium mb-3">
            {flow.summary}
          </p>
        )}

        {/* Confirmation stage — confidence < 0.6 */}
        {flow.stage === "confirming" && flow.summary && (
          <div className="mb-3 space-y-2">
            <p className="text-sm text-text-primary font-medium">{flow.summary}</p>
            <p className="text-[11px] text-text-muted">
              {flow.intent?.confidence !== undefined
                ? `Apex ficou com ${Math.round(flow.intent.confidence * 100)}% de certeza — confirme antes de gravar.`
                : 'Confirme antes de gravar.'}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={handleConfirmExecute}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold rounded-input px-3 py-1.5 bg-brand-primary text-black hover:opacity-90 transition-opacity"
              >
                <Check size={12} /> Confirmar
              </button>
              <button
                onClick={handleCancelExecute}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium rounded-input px-3 py-1.5 border border-[var(--color-border)] hover:bg-background/50 transition-colors"
              >
                <X size={12} /> Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Error */}
        {flow.stage === "error" && flow.errorMsg && (
          <p className="text-sm text-danger/90 mb-2">{flow.errorMsg}</p>
        )}

        {/* Undo button */}
        {flow.stage === "done" && flow.undoToken && undoExpiresAt && (
          <button
            onClick={handleUndo}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium rounded-input px-3 py-1.5 border border-[var(--color-border)] hover:bg-background/50 transition-colors"
          >
            <Undo2 size={12} />
            Desfazer ({Math.max(0, Math.ceil((undoExpiresAt - Date.now()) / 1000))}s)
          </button>
        )}
      </div>
    </div>,
    document.body,
  ) : null;

  return (
    <>
      {fab}
      {modal}
      <VoiceHelpModal open={showHelp} onClose={markSeen} />
    </>
  );
}
