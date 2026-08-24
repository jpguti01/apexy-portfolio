import { describe, expect, it } from "vitest";
import { calculateLateFeesBrl, resolveOriginalChargeCents } from "./amounts";

describe("payment amount normalization", () => {
  it("prefers the canonical checkout amount", () => {
    expect(resolveOriginalChargeCents({ amount: 79, checkoutAmountCents: 7900, subscriptionId: null })).toBe(7900);
  });

  it("supports old BRL and bundle-cent rows", () => {
    expect(resolveOriginalChargeCents({ amount: "79.00", checkoutAmountCents: null, subscriptionId: null })).toBe(7900);
    expect(resolveOriginalChargeCents({ amount: 7900, checkoutAmountCents: null, subscriptionId: "sub-1" })).toBe(7900);
  });

  it("calculates only a positive boleto surcharge", () => {
    const payment = { amount: 79, checkoutAmountCents: 7900, subscriptionId: null };
    expect(calculateLateFeesBrl(8067, payment)).toBe(1.67);
    expect(calculateLateFeesBrl(7900, payment)).toBe(0);
    expect(calculateLateFeesBrl(7800, payment)).toBe(0);
  });
});
