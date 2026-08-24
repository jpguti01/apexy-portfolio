import { describe, it, expect } from "vitest";
import { validatePrice } from "./validate-price";

const rule = {
  specialty: "nutricionista",
  display_name: "Nutricionista",
  min_price_cents: 8000,
  max_price_cents: 30000,
  platform_fee_pct: 25,
  active: true,
  created_at: "",
  updated_at: "",
};

describe("validatePrice", () => {
  it("aceita preço no piso", () => {
    expect(validatePrice(8000, rule)).toEqual({ ok: true });
  });
  it("aceita preço no teto", () => {
    expect(validatePrice(30000, rule)).toEqual({ ok: true });
  });
  it("aceita preço no meio", () => {
    expect(validatePrice(15000, rule)).toEqual({ ok: true });
  });
  it("rejeita abaixo do piso", () => {
    const r = validatePrice(7999, rule);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/m[íi]nimo/i);
  });
  it("rejeita acima do teto", () => {
    const r = validatePrice(30001, rule);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/m[áa]ximo/i);
  });
  it("rejeita regra inativa", () => {
    const r = validatePrice(15000, { ...rule, active: false });
    expect(r.ok).toBe(false);
  });
});
