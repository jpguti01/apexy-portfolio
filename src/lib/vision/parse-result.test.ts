import { describe, it, expect } from "vitest";
import { parseVisionResult } from "./parse-result";

describe("parseVisionResult", () => {
  it("parseia JSON puro válido", () => {
    const raw = JSON.stringify({
      items: [
        { name: "arroz branco", qty_g: 150, confidence: "high" },
        { name: "feijão preto", qty_g: 100, confidence: "high" },
      ],
      meal_slot_guess: "almoco",
    });
    const res = parseVisionResult(raw);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.items).toHaveLength(2);
      expect(res.data.items[0].name).toBe("arroz branco");
      expect(res.data.meal_slot_guess).toBe("almoco");
    }
  });

  it("normaliza nome pra lowercase + trim", () => {
    const raw = JSON.stringify({
      items: [{ name: "  ARROZ BRANCO COZIDO  ", qty_g: 150, confidence: "high" }],
      meal_slot_guess: "almoco",
    });
    const res = parseVisionResult(raw);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.items[0].name).toBe("arroz branco cozido");
    }
  });

  it("extrai JSON dentro de markdown ```json ... ```", () => {
    const raw = "```json\n" + JSON.stringify({
      items: [{ name: "ovo mexido", qty_g: 80, confidence: "medium" }],
      meal_slot_guess: "cafe",
    }) + "\n```";
    const res = parseVisionResult(raw);
    expect(res.ok).toBe(true);
  });

  it("extrai JSON com texto antes/depois", () => {
    const raw = `Aqui está o resultado:
${JSON.stringify({
  items: [{ name: "banana", qty_g: 120, confidence: "high" }],
  meal_slot_guess: "lanche",
})}
Espero ter ajudado!`;
    const res = parseVisionResult(raw);
    expect(res.ok).toBe(true);
  });

  it("normaliza aspas tipográficas", () => {
    // Claude às vezes retorna " " e ' ' (unicode)
    const raw = `{
      “items”: [{“name”: “maca”, “qty_g”: 100, “confidence”: “high”}],
      “meal_slot_guess”: “lanche”
    }`;
    const res = parseVisionResult(raw);
    expect(res.ok).toBe(true);
  });

  it("rejeita string vazia", () => {
    const res = parseVisionResult("");
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toBe("empty_response");
  });

  it("rejeita sem JSON algum", () => {
    const res = parseVisionResult("Desculpa, não consegui identificar nenhuma comida.");
    expect(res.ok).toBe(false);
  });

  it("rejeita JSON com schema inválido (qty_g negativa)", () => {
    const raw = JSON.stringify({
      items: [{ name: "x", qty_g: -50, confidence: "high" }],
      meal_slot_guess: "almoco",
    });
    const res = parseVisionResult(raw);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain("schema");
  });

  it("rejeita meal_slot_guess inválido", () => {
    const raw = JSON.stringify({
      items: [{ name: "x", qty_g: 50, confidence: "high" }],
      meal_slot_guess: "invalido",
    });
    const res = parseVisionResult(raw);
    expect(res.ok).toBe(false);
  });

  it("aceita items vazio (nada identificado)", () => {
    const raw = JSON.stringify({ items: [], meal_slot_guess: "outro" });
    const res = parseVisionResult(raw);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.items).toHaveLength(0);
  });

  it("aceita notes opcional", () => {
    const raw = JSON.stringify({
      items: [{ name: "x", qty_g: 50, confidence: "high" }],
      meal_slot_guess: "almoco",
      notes: "prato grande, porções generosas",
    });
    const res = parseVisionResult(raw);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.notes).toContain("generosas");
  });
});
