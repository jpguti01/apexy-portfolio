import { describe, it, expect, beforeEach } from "vitest";
import {
  PreSynthCache,
  cacheKey,
  getDefaultPreSynthCache,
  _resetDefaultPreSynthCacheForTests,
} from "./pre-synth";
import type { WhisperContext } from "./types";

const ctxStart: WhisperContext = {
  type: "workout_start",
  plan: {
    summary: "Peito + tríceps",
    totalExercises: 6,
    estimatedMin: 42,
    focusMuscles: ["peito", "tríceps"],
  },
};

const ctxStartCopy: WhisperContext = {
  type: "workout_start",
  plan: {
    summary: "Peito + tríceps",
    totalExercises: 6,
    estimatedMin: 42,
    focusMuscles: ["peito", "tríceps"],
  },
};

describe("cacheKey", () => {
  it("retorna mesma chave pra mesmo input", async () => {
    const a = await cacheKey(ctxStart, "apex");
    const b = await cacheKey(ctxStartCopy, "apex");
    expect(a).toBe(b);
  });

  it("diferencia por persona", async () => {
    const a = await cacheKey(ctxStart, "apex");
    const b = await cacheKey(ctxStart, "carolina");
    expect(a).not.toBe(b);
  });

  it("diferencia por context_type", async () => {
    const otherCtx: WhisperContext = {
      type: "workout_end",
      totalSeconds: 2700,
      setsCompleted: 20,
      setsPlanned: 24,
      prsCount: 2,
    };
    const a = await cacheKey(ctxStart, "apex");
    const b = await cacheKey(otherCtx, "apex");
    expect(a).not.toBe(b);
  });

  it("ordem das chaves do objeto não importa (stableStringify)", async () => {
    // Mesmos campos, ordem diferente
    const ctxA: WhisperContext = {
      type: "pre_set",
      exerciseName: "supino",
      setNumber: 1,
      totalSets: 4,
      weightKg: 80,
      repsHint: "8-10",
      bestWeightKg: 85,
      isFirstSet: true,
    };
    const ctxB: WhisperContext = {
      isFirstSet: true,
      bestWeightKg: 85,
      repsHint: "8-10",
      weightKg: 80,
      totalSets: 4,
      setNumber: 1,
      exerciseName: "supino",
      type: "pre_set",
    } as WhisperContext;
    const a = await cacheKey(ctxA, "apex");
    const b = await cacheKey(ctxB, "apex");
    expect(a).toBe(b);
  });
});

describe("PreSynthCache", () => {
  it("get retorna null pra key inexistente", () => {
    const c = new PreSynthCache();
    expect(c.get("nope")).toBeNull();
  });

  it("set + get retorna o valor", () => {
    const c = new PreSynthCache();
    c.set("k1", "blob:audio1", "Próxima série");
    expect(c.get("k1")).toEqual({ audio_url: "blob:audio1", text: "Próxima série" });
  });

  it("respeita TTL — expira após tempo", () => {
    let now = 1000;
    const c = new PreSynthCache({ ttlMs: 100, now: () => now });
    c.set("k1", "blob:1", "txt");
    expect(c.get("k1")).not.toBeNull();
    now = 1101; // passou TTL
    expect(c.get("k1")).toBeNull();
  });

  it("LRU evicta o mais antigo quando excede maxSize", () => {
    let now = 1000;
    const c = new PreSynthCache({ maxSize: 3, now: () => now });
    c.set("a", "blob:a", "ta");
    now = 1001;
    c.set("b", "blob:b", "tb");
    now = 1002;
    c.set("c", "blob:c", "tc");
    expect(c.size()).toBe(3);
    // Acessa A pra subir last_access (B fica mais antigo)
    now = 1003;
    expect(c.get("a")).not.toBeNull();
    // Adiciona D — esperado evictar B
    now = 1004;
    c.set("d", "blob:d", "td");
    expect(c.size()).toBe(3);
    expect(c.get("b")).toBeNull();
    expect(c.get("a")).not.toBeNull();
    expect(c.get("c")).not.toBeNull();
    expect(c.get("d")).not.toBeNull();
  });

  it("evictExpired remove apenas expirados", () => {
    let now = 1000;
    const c = new PreSynthCache({ ttlMs: 100, now: () => now });
    c.set("old", "blob:o", "to");
    now = 1050;
    c.set("new", "blob:n", "tn");
    now = 1101; // "old" expirou, "new" não
    c.evictExpired();
    expect(c.get("old")).toBeNull();
    expect(c.get("new")).not.toBeNull();
  });

  it("clear remove tudo", () => {
    const c = new PreSynthCache();
    c.set("a", "blob:a", "ta");
    c.set("b", "blob:b", "tb");
    c.clear();
    expect(c.size()).toBe(0);
  });
});

describe("getDefaultPreSynthCache singleton", () => {
  beforeEach(() => _resetDefaultPreSynthCacheForTests());

  it("retorna mesma instância em chamadas seguidas", () => {
    const a = getDefaultPreSynthCache();
    const b = getDefaultPreSynthCache();
    expect(a).toBe(b);
  });

  it("reset cria nova instância", () => {
    const a = getDefaultPreSynthCache();
    _resetDefaultPreSynthCacheForTests();
    const b = getDefaultPreSynthCache();
    expect(a).not.toBe(b);
  });
});
