"use client";

import { useState, useEffect, useRef } from "react";
import { Send, Sparkles, RotateCcw } from "lucide-react";
import { useAdminChat } from "./use-admin-chat";
import type { AdminChatMessage } from "./admin-chat-types";

const QUICK_ACTIONS = [
  "Quem está sem check-in essa semana?",
  "Qual minha receita comparada ao mês passado?",
  "Tem algum pagamento vencido?",
  "Como tá a semana?",
];

export function AdminChat({ variant }: { variant: "inline" | "modal" | "fullpage" }) {
  const { messages, pending, approving, error, send, approveAll, discardAll, clear } =
    useAdminChat();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || pending || approving) return;
    setInput("");
    void send(text);
  }

  function quickAction(text: string) {
    setInput("");
    void send(text);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const text = input.trim();
      if (!text || pending || approving) return;
      setInput("");
      void send(text);
    }
  }

  const heightCls =
    variant === "fullpage"
      ? "h-full"
      : variant === "modal"
        ? "h-[70vh]"
        : "max-h-[480px] min-h-[300px]";
  const isEmpty = messages.length === 0;

  return (
    <div className={`flex flex-col ${heightCls}`}>
      {/* Message area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 mb-3 pr-1">
        {isEmpty && (
          <>
            <div className="text-xs text-[var(--color-muted)] mb-2 flex items-center gap-2">
              <Sparkles size={12} className="text-[var(--color-primary)]" />
              Exemplos:
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {QUICK_ACTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => quickAction(q)}
                  disabled={pending || approving}
                  className="text-left px-3 py-2 rounded-lg border border-[var(--color-border)] text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg2)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {q}
                </button>
              ))}
            </div>
          </>
        )}

        {messages.map((m) => (
          <MessageRow
            key={m.id}
            message={m}
            approving={approving}
            onApproveAll={() => approveAll(m.id)}
            onDiscardAll={() => discardAll(m.id)}
          />
        ))}
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-2 p-2 rounded-md bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
          {error}
        </div>
      )}

      {/* Input row */}
      <div className="flex items-center gap-2">
        {messages.length > 0 && (
          <button
            type="button"
            onClick={clear}
            disabled={pending || approving}
            title="Nova conversa"
            className="flex-shrink-0 flex items-center justify-center h-9 w-9 rounded-lg border border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg2)] transition-colors disabled:opacity-40"
          >
            <RotateCcw size={13} />
          </button>
        )}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 items-center gap-2 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg2)]/50 focus-within:border-[var(--color-primary)] transition-colors"
        >
          <Sparkles size={14} className="text-[var(--color-primary)] shrink-0" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={pending || approving}
            placeholder="Pergunte qualquer coisa…"
            className="flex-1 bg-transparent text-sm text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={pending || approving || !input.trim()}
            className="flex items-center justify-center h-7 w-7 rounded-md bg-[var(--color-primary)] text-[var(--color-on-primary,#0a1400)] disabled:opacity-30 transition-opacity shrink-0"
            aria-label="Enviar"
          >
            <Send size={13} />
          </button>
        </form>
      </div>
    </div>
  );
}

function MessageRow({
  message,
  approving,
  onApproveAll,
  onDiscardAll,
}: {
  message: AdminChatMessage;
  approving: boolean;
  onApproveAll: () => void;
  onDiscardAll: () => void;
}) {
  const hasPending = (message.pendingActions?.length ?? 0) > 0;
  const needsReview = hasPending && !message.pendingResolved;

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] px-3 py-2 rounded-2xl rounded-tr-md bg-[var(--color-primary)] text-[var(--color-on-primary,#0a1400)] text-sm whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  // Assistant message
  return (
    <div className="flex flex-col items-start gap-2">
      <div className="max-w-[85%] px-3 py-2 rounded-2xl rounded-tl-md bg-[var(--color-bg2)] border border-[var(--color-border)] text-[var(--color-text)] text-sm whitespace-pre-wrap leading-relaxed">
        {message.content === "" ? (
          <span className="inline-flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-[var(--color-muted)] animate-bounce"
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </span>
        ) : (
          message.content
        )}
      </div>

      {/* Actions taken pills */}
      {(message.actions?.length ?? 0) > 0 && (
        <div className="flex flex-wrap gap-2 max-w-[85%]">
          {message.actions!.map((action, j) => (
            <span
              key={j}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20"
            >
              <svg
                width="10"
                height="10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              {action}
            </span>
          ))}
        </div>
      )}

      {/* Pending approval card */}
      {hasPending && (
        <div className="max-w-[90%] w-full bg-[var(--color-bg2)] border border-amber-500/30 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center gap-2">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <p className="text-xs font-semibold text-amber-400">
              {message.pendingResolved
                ? `Ações revisadas (${message.pendingActions!.length})`
                : `Aguardando aprovação — ${message.pendingActions!.length} ${message.pendingActions!.length === 1 ? "ação proposta" : "ações propostas"}`}
            </p>
          </div>
          <ul className="divide-y divide-[var(--color-border)]">
            {message.pendingActions!.map((a) => (
              <li key={a.id} className="px-4 py-3">
                <p className="text-xs font-medium text-[var(--color-text)]">{a.tool_label}</p>
                <p className="text-xs text-[var(--color-muted)] mt-0.5">{a.summary}</p>
              </li>
            ))}
          </ul>
          {needsReview && (
            <div className="px-4 py-3 border-t border-[var(--color-border)] flex gap-2 bg-[var(--color-bg)]/40">
              <button
                onClick={onDiscardAll}
                disabled={approving}
                className="flex-1 text-xs text-[var(--color-muted)] border border-[var(--color-border)] rounded-lg py-2 hover:bg-[var(--color-bg2)] transition-colors disabled:opacity-50"
              >
                Descartar
              </button>
              <button
                onClick={onApproveAll}
                disabled={approving}
                className="flex-1 text-xs font-medium bg-[var(--color-primary)] text-[var(--color-on-primary,#0a1400)] rounded-lg py-2 disabled:opacity-50 transition-opacity"
              >
                {approving ? "Salvando…" : "Aprovar e salvar"}
              </button>
            </div>
          )}
          {message.pendingResolved && (
            <div className="px-4 py-2 border-t border-[var(--color-border)] bg-[var(--color-bg)]/40">
              <p className="text-[11px] text-[var(--color-muted)]">Revisão concluída.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
