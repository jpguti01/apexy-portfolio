import { describe, it, expect } from "vitest";
import { parseStarsFilter, parseSortOption, type ReviewSort } from "../review-filters-url";

describe("parseStarsFilter", () => {
  it("aceita csv válido", () => {
    expect(parseStarsFilter("5,4")).toEqual([5, 4]);
    expect(parseStarsFilter("3")).toEqual([3]);
  });
  it("ignora valores fora 1-5", () => {
    expect(parseStarsFilter("5,4,6,0")).toEqual([5, 4]);
  });
  it("undefined / vazio retorna []", () => {
    expect(parseStarsFilter(undefined)).toEqual([]);
    expect(parseStarsFilter("")).toEqual([]);
    expect(parseStarsFilter("abc")).toEqual([]);
  });
  it("dedup", () => {
    expect(parseStarsFilter("5,5,4,4")).toEqual([5, 4]);
  });
});

describe("parseSortOption", () => {
  it("aceita opções válidas", () => {
    expect(parseSortOption("recent")).toBe("recent");
    expect(parseSortOption("oldest")).toBe("oldest");
    expect(parseSortOption("highest")).toBe("highest");
    expect(parseSortOption("lowest")).toBe("lowest");
  });
  it("default 'recent' pra inválido", () => {
    expect(parseSortOption(undefined)).toBe("recent");
    expect(parseSortOption("xyz")).toBe("recent");
    expect(parseSortOption("")).toBe("recent");
  });
  it("type narrowing", () => {
    const r: ReviewSort = parseSortOption("highest");
    expect(r).toBe("highest");
  });
});
