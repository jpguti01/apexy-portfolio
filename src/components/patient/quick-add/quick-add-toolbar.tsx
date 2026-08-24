"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  Dumbbell,
  Loader2,
  Mic,
  Plus,
  Scale,
  Utensils,
  X,
} from "lucide-react";
import { ApexDrawer } from "@/components/patient/apex/apex-drawer";
import { VisionCameraModal } from "@/components/vision/vision-camera-modal";
import { VisionResultModal } from "@/components/vision/vision-result-modal";
import { celebrate } from "@/lib/feedback/celebrations";
import { appDay } from "@/lib/date/app-day";
import type { VisionScanResponse } from "@/lib/vision/types";

type LogAction = "meal" | "trained" | "weight";
type QuickAction = LogAction | "vision" | "voice";

const ACTION_META: Record<QuickAction, { icon: typeof Utensils; label: string; color: string; bg: string }> = {
  vision: { icon: Camera, label: "Foto", color: "rgb(212 245 106)", bg: "rgba(212, 245, 106, 0.16)" },
  voice: { icon: Mic, label: "Apex", color: "rgb(181 124 245)", bg: "rgba(181, 124, 245, 0.16)" },
  meal: { icon: Utensils, label: "Comi", color: "rgb(245 135 74)", bg: "rgba(245, 135, 74, 0.16)" },
  trained: { icon: Dumbbell, label: "Treinei", color: "rgb(212 245 106)", bg: "rgba(212, 245, 106, 0.16)" },
  weight: { icon: Scale, label: "Peso", color: "rgb(212 245 106)", bg: "rgba(212, 245, 106, 0.14)" },
};

interface Props {
  unified?: boolean;
  visionEnabled?: boolean;
  externalTrigger?: boolean;
}

function isLogAction(action: QuickAction): action is LogAction {
  return action === "meal" || action === "trained" || action === "weight";
}

export function QuickAddToolbar({ unified = false, visionEnabled = false, externalTrigger = false }: Props) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<LogAction | null>(null);
  const [done, setDone] = useState<LogAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [weightOpen, setWeightOpen] = useState(false);
  const [weightVal, setWeightVal] = useState("");
  const [mealOpen, setMealOpen] = useState(false);
  const [mealText, setMealText] = useState("");
  const [apexOpen, setApexOpen] = useState(false);
  const [visionStage, setVisionStage] = useState<"idle" | "camera" | "result">("idle");
  const [visionScan, setVisionScan] = useState<VisionScanResponse | null>(null);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    function handleOpenWithMessage() {
      setApexOpen(true);
      setOpen(false);
    }
    window.addEventListener("apex:open-with-message", handleOpenWithMessage);
    return () => window.removeEventListener("apex:open-with-message", handleOpenWithMessage);
  }, []);

  useEffect(() => {
    if (!externalTrigger) return;
    function handleExternalToggle() {
      setOpen((current) => !current);
      celebrate("tap");
    }
    window.addEventListener("apex:quick-add-toggle", handleExternalToggle);
    return () => window.removeEventListener("apex:quick-add-toggle", handleExternalToggle);
  }, [externalTrigger]);

  async function logTrained() {
    if (busy) return;
    setBusy("trained");
    setError(null);
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: appDay(), trained: true }),
      });
      if (!res.ok) throw new Error("falhou");
      celebrate("small");
      setDone("trained");
      setTimeout(() => { setDone(null); setOpen(false); }, 1200);
    } catch {
      setError("Não rolou. Tenta de novo.");
    } finally {
      setBusy(null);
    }
  }

  async function logWeight() {
    const n = Number(weightVal.replace(",", "."));
    if (!isFinite(n) || n <= 0 || n > 500) {
      setError("Peso inválido");
      return;
    }
    setBusy("weight");
    setError(null);
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: appDay(), weight_kg: n }),
      });
      if (!res.ok) throw new Error("falhou");
      celebrate("small");
      setDone("weight");
      setWeightOpen(false);
      setWeightVal("");
      setTimeout(() => { setDone(null); setOpen(false); }, 1200);
    } catch {
      setError("Não rolou. Tenta de novo.");
    } finally {
      setBusy(null);
    }
  }

  async function logMeal() {
    const text = mealText.trim();
    if (!text) {
      setError("Descreve a refeição");
      return;
    }
    setBusy("meal");
    setError(null);
    try {
      const pRes = await fetch("/api/voice/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text }),
      });
      if (!pRes.ok) throw new Error("parse falhou");
      const { intent } = (await pRes.json()) as { intent: { intent: string } };
      if (intent.intent !== "log_meal") {
        setError("Não entendi como refeição. Use o Apex ou descreva melhor.");
        return;
      }
      const eRes = await fetch("/api/voice/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent, transcript: text }),
      });
      if (!eRes.ok) throw new Error("execute falhou");
      celebrate("small");
      setDone("meal");
      setMealOpen(false);
      setMealText("");
      setTimeout(() => { setDone(null); setOpen(false); }, 1200);
    } catch {
      setError("Não rolou. Tenta de novo.");
    } finally {
      setBusy(null);
    }
  }

  function openVision() {
    setOpen(false);
    setVisionStage("camera");
  }

  function closeVision() {
    setVisionStage("idle");
    setVisionScan(null);
  }

  function handleVisionSaved(_foodLogId: string) {
    celebrate("medium");
    closeVision();
    router.refresh();
  }

  function handleAction(action: QuickAction) {
    if (action === "trained") void logTrained();
    else if (action === "weight") {
      setOpen(false);
      setWeightOpen(true);
    }
    else if (action === "meal") {
      setOpen(false);
      setMealOpen(true);
    }
    else if (action === "vision") openVision();
    else if (action === "voice") {
      setOpen(false);
      setApexOpen(true);
    }
  }

  if (!mounted) return null;

  const actions: QuickAction[] = unified
    ? [
        ...(visionEnabled ? (["vision"] as QuickAction[]) : []),
        "voice",
        "meal",
        "trained",
        "weight",
      ]
    : ["meal", "trained", "weight"];

  const triggerClass = unified
    ? "fixed bottom-6 right-4 md:right-6 w-14 h-14"
    : "fixed bottom-24 right-[5.25rem] md:bottom-6 md:right-[5.5rem] w-12 h-12";

  const renderActionButton = (action: QuickAction, compact = false) => {
    const meta = ACTION_META[action];
    const Icon = meta.icon;
    const isBusy = isLogAction(action) && busy === action;
    const isDone = isLogAction(action) && done === action;
    return (
      <button
        key={action}
        type="button"
        onClick={() => handleAction(action)}
        disabled={!!busy && isLogAction(action)}
        className={
          compact
            ? "flex min-h-[76px] flex-col items-start justify-between rounded-2xl p-3 text-left shadow-lg transition-transform active:scale-95 disabled:opacity-60"
            : "flex items-center gap-2 rounded-full py-2.5 pl-3 pr-4 shadow-lg transition-transform active:scale-95 disabled:opacity-60"
        }
        style={{
          background: compact ? "rgb(16 18 22 / 0.94)" : "rgb(20 20 25 / 0.92)",
          backdropFilter: "blur(12px)",
          border: `1px solid ${meta.color}40`,
          color: "var(--color-text, #ededee)",
        }}
      >
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full"
          style={{ background: meta.bg, color: meta.color }}
        >
          {isBusy ? <Loader2 size={14} className="animate-spin" /> : isDone ? <Check size={14} /> : <Icon size={14} />}
        </span>
        <span className={compact ? "text-sm font-semibold leading-tight" : "text-sm font-semibold"}>{meta.label}</span>
      </button>
    );
  };

  const content = (
    <>
      {!externalTrigger && (
      <button
        type="button"
        onClick={() => { setOpen((o) => !o); celebrate("tap"); }}
        aria-label={open ? "Fechar atalhos rápidos" : "Atalhos rápidos"}
        className={`${triggerClass} rounded-full shadow-2xl flex items-center justify-center transition-transform active:scale-95`}
        style={{
          background: open
            ? "linear-gradient(135deg, rgb(244 63 94), rgb(220 38 127))"
            : unified
              ? "linear-gradient(135deg, rgb(255 255 255 / 0.14), rgb(255 255 255 / 0.06))"
              : "rgb(255 255 255 / 0.08)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgb(255 255 255 / 0.18)",
          color: "var(--color-text, #ededee)",
          zIndex: 60,
        }}
      >
        {open ? <X size={unified ? 22 : 20} /> : <Plus size={unified ? 24 : 20} />}
      </button>
      )}

      {open && externalTrigger && (
        <div
          className="fixed left-5 w-[min(calc(100vw_-_2.5rem),22rem)] rounded-[28px] border border-white/10 bg-black/80 p-3 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl"
          style={{ top: "calc(env(safe-area-inset-top) + 5rem)", zIndex: 70 }}
        >
          <div className="mb-3 flex items-start justify-between gap-3 px-1">
            <div>
              <p className="font-syne text-base font-extrabold text-text-primary">Ações rápidas</p>
              <p className="mt-0.5 text-xs text-text-muted">Registre sem sair do Hoje.</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar ações rápidas"
              className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-text-primary"
            >
              <X size={16} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {actions.map((action) => renderActionButton(action, true))}
          </div>
          {error && (
            <div className="mt-2 rounded-full bg-black/70 px-3 py-1.5 text-[11px] text-danger">{error}</div>
          )}
        </div>
      )}

      {open && !externalTrigger && (
        <div
          className={`fixed flex flex-col items-end gap-2 ${
            unified
              ? "bottom-[5.75rem] right-4 md:right-6"
              : "bottom-[10.5rem] right-4 md:bottom-[5rem] md:right-6"
          }`}
          style={{ zIndex: 60 }}
        >
          {actions.map((action) => {
            const meta = ACTION_META[action];
            const Icon = meta.icon;
            const isBusy = isLogAction(action) && busy === action;
            const isDone = isLogAction(action) && done === action;
            return (
              <button
                key={action}
                type="button"
                onClick={() => handleAction(action)}
                disabled={!!busy && isLogAction(action)}
                className="flex items-center gap-2 rounded-full py-2.5 pl-3 pr-4 shadow-lg transition-transform active:scale-95 disabled:opacity-60"
                style={{
                  background: "rgb(20 20 25 / 0.92)",
                  backdropFilter: "blur(12px)",
                  border: `1px solid ${meta.color}40`,
                  color: "var(--color-text, #ededee)",
                }}
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full"
                  style={{ background: meta.bg, color: meta.color }}
                >
                  {isBusy ? <Loader2 size={14} className="animate-spin" /> : isDone ? <Check size={14} /> : <Icon size={14} />}
                </span>
                <span className="text-sm font-semibold">{meta.label}</span>
              </button>
            );
          })}
          {error && (
            <div className="rounded-full bg-black/70 px-3 py-1.5 text-[11px] text-danger">{error}</div>
          )}
        </div>
      )}

      {weightOpen && (
        <div
          className="fixed inset-0 flex items-end justify-center bg-black/60 p-4 md:items-center"
          style={{ zIndex: 70 }}
          onClick={(e) => { if (e.target === e.currentTarget) setWeightOpen(false); }}
        >
          <div
            className="w-full rounded-card border p-5 md:max-w-sm"
            style={{
              background: "var(--color-bg2, #1a1a1f)",
              borderColor: "var(--color-border, #2a2a30)",
              color: "var(--color-text, #ededee)",
              paddingBottom: "max(env(safe-area-inset-bottom), 1.25rem)",
            }}
          >
            <p className="mb-3 font-syne text-base font-bold">Peso de hoje</p>
            <div className="mb-4 flex items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={weightVal}
                onChange={(e) => setWeightVal(e.target.value)}
                placeholder="0.0"
                autoFocus
                className="flex-1 border-b border-border-strong bg-transparent py-2 font-syne text-2xl font-bold outline-none focus:border-brand-primary"
              />
              <span className="text-sm text-text-muted">kg</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => { setWeightOpen(false); setWeightVal(""); setError(null); }}
                className="flex-1 rounded-input border border-[var(--color-border)] py-2.5 text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={logWeight}
                disabled={busy === "weight"}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-input bg-brand-primary py-2.5 text-sm font-semibold text-on-primary disabled:opacity-60"
              >
                {busy === "weight" ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                Salvar
              </button>
            </div>
            {error && <p className="mt-2 text-xs text-danger">{error}</p>}
          </div>
        </div>
      )}

      {mealOpen && (
        <div
          className="fixed inset-0 flex items-end justify-center bg-black/60 p-4 md:items-center"
          style={{ zIndex: 70 }}
          onClick={(e) => { if (e.target === e.currentTarget) setMealOpen(false); }}
        >
          <div
            className="w-full rounded-card border p-5 md:max-w-md"
            style={{
              background: "var(--color-bg2, #1a1a1f)",
              borderColor: "var(--color-border, #2a2a30)",
              color: "var(--color-text, #ededee)",
              paddingBottom: "max(env(safe-area-inset-bottom), 1.25rem)",
            }}
          >
            <p className="mb-1 font-syne text-base font-bold">Logar refeição rápida</p>
            <p className="mb-3 text-xs text-text-muted">
              Descreva como falaria. Ex: &quot;dois ovos e uma banana&quot;.
            </p>
            <textarea
              value={mealText}
              onChange={(e) => setMealText(e.target.value)}
              placeholder="O que você comeu?"
              rows={3}
              autoFocus
              className="mb-3 w-full rounded-input border border-border-strong bg-app-bg3 p-3 text-sm outline-none focus:border-brand-primary"
            />
            <div className="flex gap-2">
              <button
                onClick={() => { setMealOpen(false); setMealText(""); setError(null); }}
                className="flex-1 rounded-input border border-[var(--color-border)] py-2.5 text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={logMeal}
                disabled={busy === "meal"}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-input bg-brand-primary py-2.5 text-sm font-semibold text-on-primary disabled:opacity-60"
              >
                {busy === "meal" ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                Logar
              </button>
            </div>
            {error && <p className="mt-2 text-xs text-danger">{error}</p>}
          </div>
        </div>
      )}

      <ApexDrawer open={apexOpen} onClose={() => setApexOpen(false)} />

      {visionStage === "camera" && (
        <VisionCameraModal
          onClose={closeVision}
          onScanComplete={(result) => {
            setVisionScan(result);
            setVisionStage("result");
          }}
        />
      )}

      {visionStage === "result" && visionScan && (
        <VisionResultModal
          scan={visionScan}
          onClose={closeVision}
          onRetake={() => {
            setVisionScan(null);
            setVisionStage("camera");
          }}
          onSaved={handleVisionSaved}
        />
      )}
    </>
  );

  return createPortal(content, document.body);
}
