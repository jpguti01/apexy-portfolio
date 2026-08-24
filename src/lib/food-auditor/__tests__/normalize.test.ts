import { describe, it, expect } from "vitest";
import { normalizeFoodName, jaccardSimilarity } from "../normalize";

describe("normalizeFoodName", () => {
  it("lowercases and removes accents", () => {
    expect(normalizeFoodName("Arroz Integral")).toBe("arroz integral");
    expect(normalizeFoodName("Mamão Formosa")).toBe("mamao formosa");
    expect(normalizeFoodName("Açaí, polpa")).toBe("acai polpa");
  });

  it("normalizes punctuation to spaces", () => {
    expect(normalizeFoodName("Arroz, integral, cozido")).toBe("arroz integral cozido");
    expect(normalizeFoodName("Pão (de queijo)")).toBe("pao de queijo");
  });

  it("collapses multiple spaces", () => {
    expect(normalizeFoodName("  Aveia    flocos   crua  ")).toBe("aveia flocos crua");
  });

  it("handles empty string", () => {
    expect(normalizeFoodName("")).toBe("");
  });

  it("preserves single-letter tokens (e.g. 'B-12')", () => {
    expect(normalizeFoodName("vitamina B-12")).toBe("vitamina b-12");
  });
});

describe("jaccardSimilarity", () => {
  it("returns 1.0 for identical strings", () => {
    expect(jaccardSimilarity("arroz integral cozido", "arroz integral cozido")).toBe(1);
  });

  it("returns 0 for completely disjoint", () => {
    expect(jaccardSimilarity("arroz", "frango")).toBe(0);
  });

  it("returns partial for partial overlap", () => {
    const score = jaccardSimilarity("arroz integral cozido", "arroz integral cru");
    expect(score).toBeGreaterThan(0.4);
    expect(score).toBeLessThan(1);
  });

  it("ignores single-char tokens", () => {
    // 'a' tokens filtered out, only 'arroz' counts
    const score = jaccardSimilarity("a arroz", "arroz");
    expect(score).toBe(1);
  });

  it("returns 0 for empty inputs", () => {
    expect(jaccardSimilarity("", "arroz")).toBe(0);
    expect(jaccardSimilarity("arroz", "")).toBe(0);
  });
});
