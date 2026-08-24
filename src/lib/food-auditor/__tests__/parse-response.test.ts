import { describe, it, expect } from "vitest";
import { parseAuditResponse } from "../parse-response";

describe("parseAuditResponse", () => {
  it("parses valid response", () => {
    const raw = JSON.stringify({
      name_ok: true,
      suggested_name: null,
      macros_assessment: "consistent",
      suggested_macros: null,
      confidence: 0.92,
      reasoning: "valores batem com TACO",
      sources: [{ name: "TACO", taco_id: "T001", match_score: 0.95 }],
    });
    const parsed = parseAuditResponse(raw);
    expect(parsed.name_ok).toBe(true);
    expect(parsed.confidence).toBe(0.92);
    expect(parsed.sources).toHaveLength(1);
  });

  it("strips markdown code fences", () => {
    const raw = '```json\n{"name_ok":true,"suggested_name":null,"macros_assessment":"consistent","suggested_macros":null,"confidence":0.8,"reasoning":"ok","sources":[]}\n```';
    const parsed = parseAuditResponse(raw);
    expect(parsed.confidence).toBe(0.8);
  });

  it("handles prosa antes/depois do JSON", () => {
    const raw = 'Aqui está minha análise:\n{"name_ok":false,"suggested_name":"Arroz integral cozido","macros_assessment":"minor_drift","suggested_macros":{"kcal":124,"protein_g":2.6,"fat_g":1.0,"carbs_g":25.8,"fiber_g":2.7,"sodium_mg":1},"confidence":0.88,"reasoning":"ok","sources":[]}\nFim.';
    const parsed = parseAuditResponse(raw);
    expect(parsed.name_ok).toBe(false);
    expect(parsed.suggested_name).toBe("Arroz integral cozido");
    expect(parsed.suggested_macros?.protein_g).toBe(2.6);
  });

  it("rejects confidence fora de range", () => {
    const raw = JSON.stringify({
      name_ok: true, suggested_name: null, macros_assessment: "consistent",
      suggested_macros: null, confidence: 1.5, reasoning: "", sources: [],
    });
    expect(() => parseAuditResponse(raw)).toThrow();
  });

  it("rejects macros_assessment inválido", () => {
    const raw = JSON.stringify({
      name_ok: true, suggested_name: null, macros_assessment: "great",
      suggested_macros: null, confidence: 0.8, reasoning: "", sources: [],
    });
    expect(() => parseAuditResponse(raw)).toThrow();
  });

  it("aceita reasoning ausente (default empty)", () => {
    const raw = JSON.stringify({
      name_ok: true, suggested_name: null, macros_assessment: "consistent",
      suggested_macros: null, confidence: 0.8, sources: [],
    });
    const parsed = parseAuditResponse(raw);
    expect(parsed.reasoning).toBe("");
  });

  it("rejects suggested_macros com valores absurdos", () => {
    const raw = JSON.stringify({
      name_ok: false, suggested_name: "X", macros_assessment: "implausible",
      suggested_macros: { kcal: 9999, protein_g: 200, fat_g: 200, carbs_g: 200, fiber_g: null, sodium_mg: null },
      confidence: 0.9, reasoning: "", sources: [],
    });
    expect(() => parseAuditResponse(raw)).toThrow();
  });
});
