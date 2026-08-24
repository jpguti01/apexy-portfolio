import { describe, it, expect } from "vitest";
import { formatDisplayName } from "../display-name";

describe("formatDisplayName", () => {
  it("multi-word: primeiro nome + inicial sobrenome", () => {
    expect(formatDisplayName("João Pedro Gutierrez")).toBe("João G.");
  });
  it("nome com acentos preserva", () => {
    expect(formatDisplayName("ana clara")).toBe("Ana C.");
  });
  it("single-word: retorna capitalizado", () => {
    expect(formatDisplayName("ana")).toBe("Ana");
    expect(formatDisplayName("Ana")).toBe("Ana");
  });
  it("two-word: primeiro + inicial do segundo", () => {
    expect(formatDisplayName("Maria José")).toBe("Maria J.");
  });
  it("trim de espaços externos", () => {
    expect(formatDisplayName("  João  Silva  ")).toBe("João S.");
  });
  it("string vazia retorna 'Anônimo'", () => {
    expect(formatDisplayName("")).toBe("Anônimo");
    expect(formatDisplayName("   ")).toBe("Anônimo");
  });
});
