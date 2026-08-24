"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Sparkles, X, AlertCircle } from "lucide-react";

interface BatchResult {
  ok: boolean;
  processed?: number;
  informational?: number;
  flag_name?: number;
  flag_macros?: number;
  low_confidence?: number;
  errored?: number;
  done?: boolean;
  total_public?: number;
  audited_so_far?: number;
  error?: string;
}

interface RunStats {
  totalProcessed: number;
  informational: number;
  flag_name: number;
  flag_macros: number;
  low_confidence: number;
  errored: number;
  batches: number;
}

const BATCH_SIZE = 50;

/**
 * Runner client-side que chama /api/admin/food-audit/run-batch em loop
 * até esgotar a fila. Mostra modal com barra de progresso, stats acumulados
 * e botão de cancelar.
 *
 * Estratégia:
 *  - Cada batch processa 50 itens em ~150-250s (paralelismo 3x)
 *  - 3.514 / 50 ≈ 71 batches ≈ ~3-5 horas em background
 *  - Janela aberta = continua rodando. Fechar pausa (próxima sessão retoma)
 */
export function FoodAuditFullRunner() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);

  // Portal mount guard — só renderiza modal depois que document.body existe
  useEffect(() => {
    setMounted(true);
  }, []);
  const [stats, setStats] = useState<RunStats>({
    totalProcessed: 0, informational: 0, flag_name: 0, flag_macros: 0,
    low_confidence: 0, errored: 0, batches: 0,
  });
  const [progress, setProgress] = useState<{ audited: number; total: number }>({
    audited: 0, total: 0,
  });
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const cancelRef = useRef(false);

  async function runBatch(): Promise<BatchResult> {
    const res = await fetch("/api/admin/food-audit/run-batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ limit: BATCH_SIZE }),
    });
    return res.json();
  }

  async function startRun() {
    if (!confirm(
      `Auditar TODOS os ~3.514 alimentos com IA?\n\n` +
      `• Vai chamar Claude API ~3.514 vezes (~US$49 total)\n` +
      `• Vai levar ~3-5 horas em background\n` +
      `• Esta janela precisa ficar aberta — fechar pausa o processo\n` +
      `• Pode cancelar a qualquer momento\n\n` +
      `Cada batch processa 50 itens (~3-4min). Você verá o progresso aqui.`
    )) return;

    cancelRef.current = false;
    setRunning(true);
    setDone(false);
    setErrMsg(null);
    setStats({ totalProcessed: 0, informational: 0, flag_name: 0, flag_macros: 0, low_confidence: 0, errored: 0, batches: 0 });

    while (!cancelRef.current) {
      try {
        const r = await runBatch();
        if (!r.ok) {
          setErrMsg(r.error ?? "Falha desconhecida");
          break;
        }
        setStats((s) => ({
          totalProcessed: s.totalProcessed + (r.processed ?? 0),
          informational: s.informational + (r.informational ?? 0),
          flag_name: s.flag_name + (r.flag_name ?? 0),
          flag_macros: s.flag_macros + (r.flag_macros ?? 0),
          low_confidence: s.low_confidence + (r.low_confidence ?? 0),
          errored: s.errored + (r.errored ?? 0),
          batches: s.batches + 1,
        }));
        setProgress({
          audited: r.audited_so_far ?? 0,
          total: r.total_public ?? 0,
        });
        if (r.done || (r.processed ?? 0) === 0) {
          setDone(true);
          break;
        }
      } catch (e) {
        setErrMsg(e instanceof Error ? e.message : String(e));
        break;
      }
    }

    setRunning(false);
  }

  function handleCancel() {
    cancelRef.current = true;
  }

  function handleClose() {
    if (running && !confirm("Cancelar a auditoria em andamento?")) return;
    cancelRef.current = true;
    setOpen(false);
  }

  // Warn antes de fechar a aba se estiver rodando
  useEffect(() => {
    if (!running) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "Auditoria em andamento. Fechar agora vai pausar o processo.";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [running]);

  const pct = progress.total > 0 ? Math.round((progress.audited / progress.total) * 100) : 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium rounded-input px-3 py-1.5 border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/15 text-amber-300 transition-colors"
      >
        <Sparkles size={12} />
        Auditar todos (~3.514)
      </button>

      {open && mounted && createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ background: "rgb(0 0 0 / 0.75)", zIndex: 9999 }}
          onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
        >
          <div
            className="relative w-full max-w-lg rounded-card border p-6 shadow-2xl"
            style={{
              background: "var(--color-bg2, #1a1a1f)",
              borderColor: "var(--color-border, #2a2a30)",
              color: "var(--color-text, #ededee)",
            }}
          >
            <button
              onClick={handleClose}
              className="absolute top-3 right-3 text-text-muted hover:text-text-primary"
              aria-label="Fechar"
            >
              <X size={16} />
            </button>

            <h2 className="text-lg font-syne font-bold text-text-primary mb-1">
              Auditoria completa da biblioteca
            </h2>
            <p className="text-xs text-text-muted mb-4 leading-relaxed">
              Roda o agente IA em todos os alimentos públicos. Cada sugestão fica em fila
              pra revisão manual com links pra TBCA USP, IBGE POF e Open Food Facts.
            </p>

            {/* Progress bar */}
            {(running || stats.batches > 0) && (
              <div className="mb-4">
                <div className="flex items-center justify-between text-[11px] text-text-muted mb-1">
                  <span>
                    {progress.audited.toLocaleString("pt-BR")} / {progress.total.toLocaleString("pt-BR")} auditados ({pct}%)
                  </span>
                  <span>{stats.batches} batches · {stats.totalProcessed} nesta sessão</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--color-border)" }}>
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      background: "linear-gradient(90deg, rgb(168 85 247), rgb(212 245 106))",
                    }}
                  />
                </div>
              </div>
            )}

            {/* Stats grid */}
            {stats.batches > 0 && (
              <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                <StatBox label="Nome flagged" value={stats.flag_name} color="rgb(212 245 106)" />
                <StatBox label="Macros flagged" value={stats.flag_macros} color="rgb(234 179 8)" />
                <StatBox label="OK" value={stats.informational} color="rgb(150 150 150)" />
                <StatBox label="Conf baixa" value={stats.low_confidence} color="rgb(120 120 120)" />
                <StatBox label="Erros" value={stats.errored} color="rgb(244 63 94)" />
                <StatBox label="Total" value={stats.totalProcessed} color="rgb(168 85 247)" />
              </div>
            )}

            {errMsg && (
              <div
                className="mb-3 rounded-md border p-2 flex items-start gap-2 text-[11px]"
                style={{ borderColor: "rgb(244 63 94 / 0.3)", background: "rgb(244 63 94 / 0.08)" }}
              >
                <AlertCircle size={14} className="text-danger flex-shrink-0 mt-0.5" />
                <span className="text-danger">{errMsg}</span>
              </div>
            )}

            {done && !errMsg && (
              <p className="mb-3 text-[11px] text-brand-primary">
                ✓ Auditoria concluída — não restam mais itens pra auditar agora. Revise as sugestões na lista.
              </p>
            )}

            <div className="flex items-center gap-2">
              {!running && !done && (
                <button
                  onClick={startRun}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium bg-brand-primary text-on-primary rounded-input px-4 py-2 active:scale-[0.98] transition-transform"
                >
                  <Sparkles size={13} />
                  Iniciar auditoria completa
                </button>
              )}
              {running && (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-text-muted">
                    <Loader2 size={13} className="animate-spin" />
                    Auditando batch {stats.batches + 1}…
                  </span>
                  <button
                    onClick={handleCancel}
                    className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium rounded-input px-3 py-1.5 border border-[var(--color-border)] text-text-muted hover:text-text-primary"
                  >
                    Cancelar após este batch
                  </button>
                </>
              )}
              {!running && (done || stats.batches > 0) && (
                <button
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium rounded-input px-3 py-1.5 border border-[var(--color-border)] text-text-primary"
                >
                  Recarregar lista
                </button>
              )}
            </div>

            <p className="mt-3 text-[10px] text-text-muted/70 leading-relaxed">
              Tempo estimado: ~3-5 horas pra 3.514 alimentos. Custo estimado: ~US$49 (Claude Sonnet 4.6).
              Fechar a janela pausa — pode retomar depois (skip automático dos já auditados).
            </p>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

function StatBox({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-md border p-2" style={{ borderColor: "var(--color-border)" }}>
      <p className="text-[9px] uppercase tracking-widest text-text-muted/60 leading-tight">{label}</p>
      <p className="text-sm font-medium tabular-nums" style={{ color }}>{value.toLocaleString("pt-BR")}</p>
    </div>
  );
}
