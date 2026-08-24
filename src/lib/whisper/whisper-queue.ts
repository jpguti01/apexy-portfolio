// Apex Whisper v1 — fila de utterances (classe pura, sem React).
//
// Modelo:
// - `queue`: FIFO ordenada por priority desc + enqueued_at asc (tie-break).
// - `current`: a utterance ativamente sendo gerada/reproduzida (ou null).
// - `enqueue(input)`: cria utterance com id+timestamp, insere ordenadamente.
//   Se não há `current`, promove a primeira pra current.
// - `markCurrentDone()`: chamada pelo audio onended; status = "played",
//   current = próxima da queue (ou null).
// - `skip()`: aborta current, status = "skipped", avança pra próxima.
// - `clear()`: zera queue + current (workout pause/cancel).
// - `subscribe(fn)`: registra listener chamado em qualquer mudança;
//   retorna função de unsubscribe.
//
// Toda mutação dispara emit pros subscribers. Hook React usa isso pra
// forçar re-render via useState.

import type {
  WhisperEnqueueInput,
  WhisperUtterance,
} from "./types";

type Listener = () => void;

let _idCounter = 0;
function genId(): string {
  // Não usa crypto.randomUUID pra evitar dependência de env client/server.
  // ID local não precisa ser criptograficamente único.
  _idCounter++;
  return `wh_${Date.now().toString(36)}_${_idCounter.toString(36)}`;
}

export class WhisperQueue {
  private _queue: WhisperUtterance[] = [];
  private _current: WhisperUtterance | null = null;
  private listeners = new Set<Listener>();
  private now: () => number;

  constructor(opts?: { now?: () => number }) {
    this.now = opts?.now ?? (() => Date.now());
  }

  /** Snapshot da queue (NÃO inclui current). Imutável. */
  get queue(): readonly WhisperUtterance[] {
    return this._queue;
  }

  get current(): WhisperUtterance | null {
    return this._current;
  }

  /**
   * Adiciona utterance na queue. Se não há current ativa, promove ela
   * imediatamente. Insere ordenadamente por priority desc (tie-break por
   * enqueued_at asc).
   */
  enqueue(input: WhisperEnqueueInput): WhisperUtterance {
    const utterance: WhisperUtterance = {
      id: genId(),
      context: input.context,
      persona_slug: input.persona_slug,
      priority: input.priority,
      status: "queued",
      enqueued_at: this.now(),
    };

    if (this._current === null) {
      // Promove direto sem passar pela queue.
      this._current = { ...utterance, status: "generating" };
      this.emit();
      return this._current;
    }

    // Insere na queue ordenadamente.
    const insertAt = this._queue.findIndex((u) => u.priority < utterance.priority);
    if (insertAt === -1) {
      this._queue.push(utterance);
    } else {
      this._queue.splice(insertAt, 0, utterance);
    }
    this.emit();
    return utterance;
  }

  /**
   * Atualiza a utterance current (preencher text/audio_url quando o server
   * responder, mudar status pra "playing", etc).
   */
  updateCurrent(patch: Partial<WhisperUtterance>): void {
    if (this._current === null) return;
    this._current = { ...this._current, ...patch };
    this.emit();
  }

  /** Chamada pelo audio onended — current vira "played", próxima sobe. */
  markCurrentDone(): void {
    if (this._current === null) return;
    this._current = { ...this._current, status: "played" };
    this.advance();
  }

  /** Chamada quando current dá erro — current vira "error", próxima sobe. */
  markCurrentError(error: string): void {
    if (this._current === null) return;
    this._current = { ...this._current, status: "error", error };
    this.advance();
  }

  /** Skip user-initiated — aborta current, avança. */
  skip(): void {
    if (this._current === null) return;
    this._current = { ...this._current, status: "skipped" };
    this.advance();
  }

  /** Limpa tudo (workout end/pause/cancel). */
  clear(): void {
    if (this._current !== null) {
      this._current = { ...this._current, status: "skipped" };
    }
    this._current = null;
    this._queue = [];
    this.emit();
  }

  /**
   * Registra listener pra mudanças. Retorna função de unsubscribe.
   * Listener é chamado de forma sync — não passa argumento, hook lê
   * `current` / `queue` direto.
   */
  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private advance(): void {
    const next = this._queue.shift() ?? null;
    this._current = next === null ? null : { ...next, status: "generating" };
    this.emit();
  }

  private emit(): void {
    for (const fn of this.listeners) {
      try {
        fn();
      } catch {
        // Listener jogou — não derrubar os outros.
      }
    }
  }
}
