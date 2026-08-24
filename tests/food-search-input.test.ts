import { describe, it, expect } from "vitest";
import { filterItems } from "@/lib/prescription-builder/library-provider";

describe("filterItems", () => {
  it("retorna primeiros N quando query vazia", () => {
    const items = [{ name: "A" }, { name: "B" }, { name: "C" }];
    expect(filterItems(items, "", 6)).toHaveLength(3);
    expect(filterItems(items, "", 2)).toHaveLength(2);
  });

  it("ordena startsWith antes de includes", () => {
    const r = filterItems([{ name: "Bacon" }, { name: "Iogurte com bacon" }, { name: "Banana" }], "ba", 6);
    expect(r.map(i => i.name)).toEqual(["Bacon", "Banana", "Iogurte com bacon"]);
  });

  it("é case-insensitive (preservando acentos)", () => {
    const items = [{ name: "Pão integral" }, { name: "Pão francês" }];
    expect(filterItems(items, "Pão", 6)).toHaveLength(2);
    expect(filterItems(items, "PÃO", 6)).toHaveLength(2);
    expect(filterItems(items, "pao", 6)).toHaveLength(0); // sem normalize de acento
  });

  it("respeita limit", () => {
    const items = Array.from({ length: 20 }, (_, i) => ({ name: `Item ${i}` }));
    expect(filterItems(items, "", 5)).toHaveLength(5);
    expect(filterItems(items, "Item", 3)).toHaveLength(3);
  });
});
