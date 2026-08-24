import { describe, it, expect } from "vitest";
import { parseVoiceIntent, summarizeIntent } from "../parse-intent";

describe("parseVoiceIntent", () => {
  it("parses log_meal output", () => {
    const raw = JSON.stringify({
      intent: "log_meal",
      confidence: 0.85,
      meal: { slot: "almoco", items: [{ name: "arroz", qty_g: 100 }, { name: "frango", qty_g: 150 }] },
    });
    const r = parseVoiceIntent(raw);
    expect(r.intent).toBe("log_meal");
    if (r.intent === "log_meal") {
      expect(r.meal.slot).toBe("almoco");
      expect(r.meal.items).toHaveLength(2);
    }
  });

  it("parses log_workout", () => {
    const raw = JSON.stringify({
      intent: "log_workout",
      confidence: 0.95,
      workout: { muscle_groups: ["peito", "triceps"], duration_min: 60, intensity: null, notes: null },
    });
    const r = parseVoiceIntent(raw);
    expect(r.intent).toBe("log_workout");
    if (r.intent === "log_workout") expect(r.workout.duration_min).toBe(60);
  });

  it("parses log_weight", () => {
    const raw = JSON.stringify({ intent: "log_weight", confidence: 0.98, weight_kg: 76 });
    const r = parseVoiceIntent(raw);
    expect(r.intent).toBe("log_weight");
    if (r.intent === "log_weight") expect(r.weight_kg).toBe(76);
  });

  it("parses query_stats", () => {
    const raw = JSON.stringify({ intent: "query_stats", confidence: 0.9, query: "today" });
    const r = parseVoiceIntent(raw);
    expect(r.intent).toBe("query_stats");
  });

  it("parses unknown with reason", () => {
    const raw = JSON.stringify({ intent: "unknown", confidence: 0.95, reason: "Frase não relacionada" });
    const r = parseVoiceIntent(raw);
    expect(r.intent).toBe("unknown");
  });

  it("strips markdown fences", () => {
    const raw = '```json\n{"intent":"log_weight","confidence":0.9,"weight_kg":80}\n```';
    const r = parseVoiceIntent(raw);
    expect(r.intent).toBe("log_weight");
  });

  it("tolerates prosa antes/depois do JSON", () => {
    const raw = 'Aqui o JSON:\n{"intent":"log_weight","confidence":0.9,"weight_kg":75}\nFim.';
    const r = parseVoiceIntent(raw);
    expect(r.intent).toBe("log_weight");
  });

  it("rejects invalid weight (>300kg)", () => {
    const raw = JSON.stringify({ intent: "log_weight", confidence: 1, weight_kg: 9000 });
    expect(() => parseVoiceIntent(raw)).toThrow();
  });

  it("rejects meal sem items", () => {
    const raw = JSON.stringify({
      intent: "log_meal",
      confidence: 0.9,
      meal: { slot: "almoco", items: [] },
    });
    expect(() => parseVoiceIntent(raw)).toThrow();
  });

  it("rejects qty_g absurdo (>2000g)", () => {
    const raw = JSON.stringify({
      intent: "log_meal",
      confidence: 0.9,
      meal: { slot: "almoco", items: [{ name: "arroz", qty_g: 5000 }] },
    });
    expect(() => parseVoiceIntent(raw)).toThrow();
  });
});

describe("summarizeIntent", () => {
  it("summarizes meal", () => {
    const s = summarizeIntent({
      intent: "log_meal",
      confidence: 0.9,
      meal: { slot: "almoco", items: [{ name: "arroz", qty_g: 100 }, { name: "frango", qty_g: 150 }] },
    });
    expect(s).toContain("Almoço");
    expect(s).toContain("100g arroz");
    expect(s).toContain("150g frango");
  });

  it("summarizes workout com duração", () => {
    const s = summarizeIntent({
      intent: "log_workout",
      confidence: 0.95,
      workout: { muscle_groups: ["peito", "triceps"], duration_min: 60, intensity: null, notes: null },
    });
    expect(s).toContain("60min");
    expect(s).toContain("peito");
  });

  it("summarizes weight", () => {
    const s = summarizeIntent({ intent: "log_weight", confidence: 1, weight_kg: 76.5 });
    expect(s).toContain("76.5kg");
  });

  it("summarizes unknown com reason", () => {
    const s = summarizeIntent({ intent: "unknown", confidence: 0.5, reason: "Frase confusa" });
    expect(s).toContain("Frase confusa");
  });
});
