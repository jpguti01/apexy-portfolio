"use client";

import { useState } from "react";
import type { AdminChatMessage, PendingAction, UseAdminChatReturn } from "./admin-chat-types";
import { createTextDeltaBatcher } from "@/lib/apex/client-stream-batcher";

/**
 * Hook que gerencia a conversa com o Apex em modo admin.
 *
 * O endpoint /api/apex retorna SSE (text/event-stream) com eventos JSON:
 *   data: {"type":"delta","text":"..."}\n\n   → append incremental
 *   data: {"type":"replace","text":"..."}\n\n  → substituição completa (self-critique)
 *   data: {"type":"pending",...}\n\n           → ações aguardando aprovação
 *   data: {"type":"done","response":"..."}\n\n → fim do turno
 *   data: {"type":"error","message":"..."}\n\n → erro do servidor
 * Erros síncronos (auth, rate limit) chegam como JSON puro (Content-Type: application/json).
 */

type SSEEvent =
  | { type: "delta"; text: string }
  | { type: "replace"; text: string }
  | { type: "pending"; response?: string; pending_actions?: PendingAction[]; checkpoint?: unknown; checkpoint_sig?: string; actions_taken?: string[] }
  | { type: "done"; response?: string; actions_taken?: string[] }
  | { type: "error"; message: string };

async function consumeSSEStream(
  res: Response,
  callbacks: {
    onDelta: (text: string) => void;
    onReplace: (text: string) => void;
    onPending: (evt: Extract<SSEEvent, { type: "pending" }>) => void;
    onDone: (evt: Extract<SSEEvent, { type: "done" }>) => void;
    onError: (msg: string) => void;
  },
) {
  const contentType = res.headers.get("Content-Type") ?? "";

  // Fallback: erros síncronos chegam como JSON puro (auth, daily_limit, etc.)
  if (!contentType.includes("text/event-stream")) {
    const data = await res.json().catch(() => ({} as Record<string, unknown>));
    if (res.status === 429 && (data as { error?: string }).error === "daily_limit") {
      const d = data as { message?: string; upgrade_url?: string };
      callbacks.onError(d.message ?? "Limite diário atingido.");
      return;
    }
    callbacks.onError((data as { error?: string }).error ?? `HTTP ${res.status}`);
    return;
  }

  if (!res.body) {
    callbacks.onError("Stream vazio");
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // SSE events separados por \n\n
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";

    for (const block of events) {
      const line = block.trim();
      if (!line.startsWith("data:")) continue;
      try {
        const evt = JSON.parse(line.slice(5).trim()) as SSEEvent;
        switch (evt.type) {
          case "delta":
            callbacks.onDelta(evt.text ?? "");
            break;
          case "replace":
            callbacks.onReplace(evt.text ?? "");
            break;
          case "pending":
            callbacks.onPending(evt);
            break;
          case "done":
            callbacks.onDone(evt);
            break;
          case "error":
            callbacks.onError(evt.message ?? "Erro do servidor");
            break;
        }
      } catch {
        // evento malformado — ignora
      }
    }
  }
}

export function useAdminChat(): UseAdminChatReturn {
  const [messages, setMessages] = useState<AdminChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Atualiza in-place a última assistant message. */
  function patchLastAssistant(updater: (m: AdminChatMessage) => AdminChatMessage) {
    setMessages((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      if (last.role !== "assistant") return prev;
      const updated = [...prev];
      updated[prev.length - 1] = updater(last);
      return updated;
    });
  }

  async function send(text: string) {
    if (!text.trim() || pending || approving) return;
    setError(null);
    setPending(true);

    const userMsg: AdminChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    const assistantPlaceholder: AdminChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);

    const deltas = createTextDeltaBatcher((chunk) =>
      patchLastAssistant((m) => ({ ...m, content: m.content + chunk })),
    );

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      const res = await fetch("/api/apex", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          apex_mode: "admin",
          history: JSON.stringify(history),
        }),
      });

      await consumeSSEStream(res, {
        onDelta: deltas.push,
        onReplace: (t) => {
          deltas.cancel();
          patchLastAssistant((m) => ({ ...m, content: t }));
        },
        onPending: (d) => {
          deltas.flush();
          patchLastAssistant((m) => ({
            ...m,
            content: d.response ?? m.content,
            actions: d.actions_taken ?? [],
            pendingActions: d.pending_actions,
            checkpoint: d.checkpoint,
            checkpointSig: d.checkpoint_sig,
          }));
        },
        onDone: (d) => {
          deltas.flush();
          patchLastAssistant((m) => ({
            ...m,
            content: d.response ?? m.content,
            actions: d.actions_taken ?? [],
          }));
        },
        onError: (msg) => {
          deltas.cancel();
          setError(msg);
          patchLastAssistant((m) => ({ ...m, content: msg }));
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro de comunicação com o Apex.";
      setError(msg);
      patchLastAssistant((m) => ({ ...m, content: msg }));
    } finally {
      deltas.flush();
      setPending(false);
    }
  }

  async function resolvePending(messageId: string, approvedIds: string[]) {
    const target = messages.find((m) => m.id === messageId);
    if (!target?.pendingActions || !target.checkpoint || approving) return;

    setApproving(true);
    setError(null);

    setMessages((prev) => {
      const updated = prev.map((m) =>
        m.id === messageId ? { ...m, pendingResolved: true } : m,
      );
      updated.push({
        id: crypto.randomUUID(),
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
      });
      return updated;
    });

    const deltas = createTextDeltaBatcher((chunk) =>
      patchLastAssistant((m) => ({ ...m, content: m.content + chunk })),
    );

    try {
      const res = await fetch("/api/apex", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "execute_pending",
          approved_ids: approvedIds,
          checkpoint: target.checkpoint,
          checkpoint_sig: target.checkpointSig,
        }),
      });

      await consumeSSEStream(res, {
        onDelta: deltas.push,
        onReplace: (t) => {
          deltas.cancel();
          patchLastAssistant((m) => ({ ...m, content: t }));
        },
        onPending: (d) => {
          deltas.flush();
          patchLastAssistant((m) => ({
            ...m,
            content: d.response ?? m.content,
            actions: d.actions_taken ?? [],
            pendingActions: d.pending_actions,
            checkpoint: d.checkpoint,
            checkpointSig: d.checkpoint_sig,
          }));
        },
        onDone: (d) => {
          deltas.flush();
          patchLastAssistant((m) => ({
            ...m,
            content: d.response ?? m.content,
            actions: d.actions_taken ?? [],
          }));
        },
        onError: (msg) => {
          deltas.cancel();
          setError(msg);
          patchLastAssistant((m) => ({ ...m, content: msg }));
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao aplicar as ações.";
      setError(msg);
      patchLastAssistant((m) => ({ ...m, content: msg }));
    } finally {
      deltas.flush();
      setApproving(false);
    }
  }

  return {
    messages,
    pending,
    approving,
    error,
    send,
    approveAll: (messageId) => {
      const target = messages.find((m) => m.id === messageId);
      const ids = target?.pendingActions?.map((a) => a.id) ?? [];
      return resolvePending(messageId, ids);
    },
    discardAll: (messageId) => resolvePending(messageId, []),
    clear: () => {
      setMessages([]);
      setError(null);
    },
  };
}
