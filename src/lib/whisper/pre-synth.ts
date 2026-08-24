// Apex Whisper v1 — cache de pré-síntese pra reduzir latência percebida.
//
// Durante uma série de ~30s, o engine pode pré-gerar as 3 prováveis próximas
// falas em background. Quando o evento real chega, o áudio já está em cache.
//
// Características:
// - Module-scoped Map (single instance por processo client).
// - TTL: 10min. Treino dura ~45min, refresh suficiente.
// - LRU: max 20 entries. Após cap, evicta o menos recentemente acessado.
// - cacheKey: SHA-256 de (context_type + persona_slug + JSON canonical do
//   payload). Determinístico — mesmo input gera mesma chave.

import type { WhisperContext, PersonaSlug } from "./types";

const DEFAULT_TTL_MS = 10 * 60 * 1000;
const DEFAULT_MAX_SIZE = 20;

interface CacheEntry {
  audio_url: string;
  text: string;
  expires_at: number;
  /** Quando foi lido pela última vez — usado pelo LRU. */
  last_access: number;
}

/**
 * Gera chave determinística pro pré-synth cache.
 * Usa Web Crypto API quando disponível (browser/Node 18+), fallback simples
 * em sintese determinística pra ambientes sem subtle.
 */
export async function cacheKey(
  context: WhisperContext,
  persona_slug: PersonaSlug
): Promise<string> {
  const canonical = `${context.type}|${persona_slug}|${stableStringify(context)}`;

  // Web Crypto (browser + Node 18+)
  if (typeof globalThis.crypto?.subtle?.digest === "function") {
    const buf = new TextEncoder().encode(canonical);
    const hash = await globalThis.crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  // Fallback: FNV-1a 32-bit hex. Não-criptográfico mas determinístico.
  // OK porque cache key não é security-sensitive.
  let h = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) {
    h ^= canonical.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/**
 * Stringify estável: ordena chaves pra garantir que objetos equivalentes
 * geram a mesma string (diferente de JSON.stringify cuja ordem depende
 * da ordem de inserção).
 */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  const keys = Object.keys(value as Record<string, unknown>).sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${stableStringify((value as Record<string, unknown>)[k])}`)
    .join(",")}}`;
}

export class PreSynthCache {
  private store = new Map<string, CacheEntry>();
  private ttlMs: number;
  private maxSize: number;
  /** Permite injetar clock customizado pra testes. */
  private now: () => number;

  constructor(opts?: {
    ttlMs?: number;
    maxSize?: number;
    now?: () => number;
  }) {
    this.ttlMs = opts?.ttlMs ?? DEFAULT_TTL_MS;
    this.maxSize = opts?.maxSize ?? DEFAULT_MAX_SIZE;
    this.now = opts?.now ?? (() => Date.now());
  }

  get(key: string): { audio_url: string; text: string } | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expires_at <= this.now()) {
      this.store.delete(key);
      return null;
    }
    entry.last_access = this.now();
    return { audio_url: entry.audio_url, text: entry.text };
  }

  set(key: string, audio_url: string, text: string): void {
    const now = this.now();
    // Evicta expirados oportunisticamente.
    this.evictExpired();
    // LRU: se acima do cap, drop o mais antigo.
    if (this.store.size >= this.maxSize && !this.store.has(key)) {
      let oldestKey: string | null = null;
      let oldestAccess = Infinity;
      for (const [k, v] of this.store) {
        if (v.last_access < oldestAccess) {
          oldestAccess = v.last_access;
          oldestKey = k;
        }
      }
      if (oldestKey !== null) this.store.delete(oldestKey);
    }
    this.store.set(key, {
      audio_url,
      text,
      expires_at: now + this.ttlMs,
      last_access: now,
    });
  }

  evictExpired(): void {
    const now = this.now();
    for (const [k, v] of this.store) {
      if (v.expires_at <= now) this.store.delete(k);
    }
  }

  size(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }
}

/** Singleton padrão usado pelo engine em runtime. */
let _defaultInstance: PreSynthCache | null = null;
export function getDefaultPreSynthCache(): PreSynthCache {
  if (_defaultInstance === null) {
    _defaultInstance = new PreSynthCache();
  }
  return _defaultInstance;
}

/** Reseta singleton — útil em testes. */
export function _resetDefaultPreSynthCacheForTests(): void {
  _defaultInstance = null;
}
