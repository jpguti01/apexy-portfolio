"use client";

// Apex Whisper v1 — React hook wrapper sobre WhisperQueue.
//
// Cria instância singleton por componente via useRef. Subscribe + useState
// força re-render quando queue muda. Use `useSyncExternalStore` quando
// disponível (React 18+, padrão do projeto Next 16).

import { useRef, useSyncExternalStore } from "react";
import { WhisperQueue } from "./whisper-queue";
import type { WhisperEnqueueInput, WhisperUtterance } from "./types";

export interface UseWhisperQueueResult {
  current: WhisperUtterance | null;
  queue: readonly WhisperUtterance[];
  enqueue: (input: WhisperEnqueueInput) => WhisperUtterance;
  updateCurrent: (patch: Partial<WhisperUtterance>) => void;
  markCurrentDone: () => void;
  markCurrentError: (error: string) => void;
  skip: () => void;
  clear: () => void;
}

export function useWhisperQueue(): UseWhisperQueueResult {
  const ref = useRef<WhisperQueue | null>(null);
  if (ref.current === null) {
    ref.current = new WhisperQueue();
  }
  const q = ref.current;

  // Subscribe via useSyncExternalStore — re-renderiza quando queue dispara emit.
  const snapshot = useSyncExternalStore(
    (notify) => q.subscribe(notify),
    () => buildSnapshot(q),
    () => buildSnapshot(q)
  );

  return {
    current: snapshot.current,
    queue: snapshot.queue,
    enqueue: (input) => q.enqueue(input),
    updateCurrent: (patch) => q.updateCurrent(patch),
    markCurrentDone: () => q.markCurrentDone(),
    markCurrentError: (error) => q.markCurrentError(error),
    skip: () => q.skip(),
    clear: () => q.clear(),
  };
}

/**
 * Constrói snapshot estável pro useSyncExternalStore. Retornar referências
 * estáveis quando nada mudou evita re-renders desnecessários.
 */
const _cache = new WeakMap<WhisperQueue, Snapshot>();

interface Snapshot {
  current: WhisperUtterance | null;
  queue: readonly WhisperUtterance[];
  currentRef: WhisperUtterance | null;
  queueRef: readonly WhisperUtterance[];
}

function buildSnapshot(q: WhisperQueue): Snapshot {
  const cached = _cache.get(q);
  const currentNow = q.current;
  const queueNow = q.queue;
  if (
    cached &&
    cached.currentRef === currentNow &&
    cached.queueRef === queueNow
  ) {
    return cached;
  }
  const snapshot: Snapshot = {
    current: currentNow,
    queue: queueNow,
    currentRef: currentNow,
    queueRef: queueNow,
  };
  _cache.set(q, snapshot);
  return snapshot;
}
