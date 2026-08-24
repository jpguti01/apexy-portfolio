import { describe, it, expect } from "vitest";
import { summarizeFactsForPrompt, MEMORY_KEYS, type MemoryFact } from "../memory";

const baseFact = (overrides: Partial<MemoryFact> = {}): MemoryFact => ({
  patient_id: "p1",
  key: "preference",
  value: "x",
  source: "user_chat",
  confidence: 80,
  ...overrides,
});

describe("summarizeFactsForPrompt", () => {
  it("retorna string vazia quando não há facts", () => {
    expect(summarizeFactsForPrompt([])).toBe("");
  });

  it("agrupa por key e formata em linhas", () => {
    const out = summarizeFactsForPrompt([
      baseFact({ key: "allergy", value: "glúten" }),
      baseFact({ key: "allergy", value: "lactose" }),
      baseFact({ key: "preference", value: "treina manhã" }),
    ]);
    expect(out).toContain("- allergy: glúten, lactose");
    expect(out).toContain("- preference: treina manhã");
  });

  it("respeita ordem de prioridade (allergy/medical > note)", () => {
    const out = summarizeFactsForPrompt([
      baseFact({ key: "note", value: "qualquer coisa" }),
      baseFact({ key: "allergy", value: "amendoim" }),
      baseFact({ key: "medication", value: "metformina" }),
    ]);
    const lines = out.split("\n");
    const allergyIdx = lines.findIndex((l) => l.startsWith("- allergy"));
    const medIdx = lines.findIndex((l) => l.startsWith("- medication"));
    const noteIdx = lines.findIndex((l) => l.startsWith("- note"));
    // allergy primeiro, medication depois, note por último
    expect(allergyIdx).toBeLessThan(medIdx);
    expect(medIdx).toBeLessThan(noteIdx);
  });

  it("inclui keys custom (fora da PRIORITY) ao final", () => {
    const out = summarizeFactsForPrompt([
      baseFact({ key: "allergy", value: "trigo" }),
      baseFact({ key: "custom_key" as never, value: "valor custom" }),
    ]);
    const lines = out.split("\n");
    const allergyIdx = lines.findIndex((l) => l.startsWith("- allergy"));
    const customIdx = lines.findIndex((l) => l.startsWith("- custom_key"));
    expect(allergyIdx).toBeLessThan(customIdx);
  });
});

describe("MEMORY_KEYS canon", () => {
  it("inclui categorias críticas", () => {
    expect(MEMORY_KEYS).toContain("allergy");
    expect(MEMORY_KEYS).toContain("dietary_restriction");
    expect(MEMORY_KEYS).toContain("injury");
    expect(MEMORY_KEYS).toContain("medication");
    expect(MEMORY_KEYS).toContain("medical_condition");
  });

  it("não tem duplicatas", () => {
    expect(new Set(MEMORY_KEYS).size).toBe(MEMORY_KEYS.length);
  });
});
