import { describe, it, expect } from "vitest";
import {
  matchFoodLibrary,
  similarityScore,
  levenshtein,
  normalize,
  type FoodLibraryRow,
} from "./match-library";

const library: FoodLibraryRow[] = [
  {
    id: "lib-1",
    name: "arroz branco cozido",
    kcal_per_100g: 128,
    protein_per_100g: 2.5,
    carb_per_100g: 28.1,
    fat_per_100g: 0.2,
  },
  {
    id: "lib-2",
    name: "feijão preto cozido",
    kcal_per_100g: 77,
    protein_per_100g: 4.5,
    carb_per_100g: 14,
    fat_per_100g: 0.5,
  },
  {
    id: "lib-3",
    name: "frango grelhado peito",
    kcal_per_100g: 165,
    protein_per_100g: 31,
    carb_per_100g: 0,
    fat_per_100g: 3.6,
  },
];

describe("normalize", () => {
  it("remove acentos e lowercase", () => {
    expect(normalize("Feijão Preto")).toBe("feijao preto");
  });
  it("colapsa espaços", () => {
    expect(normalize("  arroz   branco  ")).toBe("arroz branco");
  });
});

describe("levenshtein", () => {
  it("distância zero pra string igual", () => {
    expect(levenshtein("abc", "abc")).toBe(0);
  });
  it("distância 1 pra substituição", () => {
    expect(levenshtein("abc", "abd")).toBe(1);
  });
  it("conta inserção e deleção", () => {
    expect(levenshtein("abc", "ac")).toBe(1);
    expect(levenshtein("ac", "abc")).toBe(1);
  });
});

describe("similarityScore", () => {
  it("retorna 1.0 pra match exato (normalizado)", () => {
    expect(similarityScore("arroz branco", "arroz branco")).toBe(1.0);
    expect(similarityScore("ARROZ BRANCO", "arroz branco")).toBe(1.0);
    expect(similarityScore("feijão", "feijao")).toBe(1.0);
  });
  it("substring match dá score alto (0.7-0.9)", () => {
    const s = similarityScore("arroz", "arroz branco cozido");
    expect(s).toBeGreaterThan(0.7);
    expect(s).toBeLessThan(0.9);
  });
  it("strings completamente diferentes dão score baixo", () => {
    const s = similarityScore("maçã", "feijão preto cozido");
    expect(s).toBeLessThan(0.5);
  });
  it("strings parcialmente similares ficam no meio", () => {
    const s = similarityScore("arroz banco", "arroz branco");
    expect(s).toBeGreaterThan(0.5);
    expect(s).toBeLessThan(1.0);
  });
});

describe("matchFoodLibrary", () => {
  it("encontra match exato", () => {
    const m = matchFoodLibrary("arroz branco cozido", library);
    expect(m).not.toBeNull();
    expect(m?.library_id).toBe("lib-1");
    expect(m?.score).toBe(1.0);
    expect(m?.per_100g.kcal).toBe(128);
  });

  it("encontra match parcial via substring", () => {
    const m = matchFoodLibrary("arroz", library);
    expect(m).not.toBeNull();
    expect(m?.library_id).toBe("lib-1");
  });

  it("retorna null quando nenhum cruza threshold", () => {
    const m = matchFoodLibrary("xpto inexistente", library, { threshold: 0.5 });
    expect(m).toBeNull();
  });

  it("retorna null com library vazia", () => {
    const m = matchFoodLibrary("qualquer", []);
    expect(m).toBeNull();
  });

  it("preserva acentos no canonical_name retornado", () => {
    const m = matchFoodLibrary("feijao", library);
    expect(m?.canonical_name).toBe("feijão preto cozido");
  });

  it("escolhe o melhor match quando há ambiguidade", () => {
    const m = matchFoodLibrary("frango grelhado peito", library);
    expect(m?.library_id).toBe("lib-3");
    expect(m?.score).toBe(1.0);
  });

  it("threshold customizado filtra", () => {
    const strict = matchFoodLibrary("arroz banco", library, { threshold: 0.95 });
    expect(strict).toBeNull();
    const loose = matchFoodLibrary("arroz banco", library, { threshold: 0.5 });
    expect(loose).not.toBeNull();
  });
});
