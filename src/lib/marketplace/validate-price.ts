import type { PricingRule } from "./pricing-rules";

export type ValidatePriceResult = { ok: true } | { ok: false; reason: string };

export function validatePrice(priceCents: number, rule: PricingRule): ValidatePriceResult {
  if (!rule.active) {
    return { ok: false, reason: "Especialidade não disponível no momento." };
  }
  if (priceCents < rule.min_price_cents) {
    const minBrl = (rule.min_price_cents / 100).toFixed(2).replace(".", ",");
    return { ok: false, reason: `Valor mínimo: R$ ${minBrl}` };
  }
  if (priceCents > rule.max_price_cents) {
    const maxBrl = (rule.max_price_cents / 100).toFixed(2).replace(".", ",");
    return { ok: false, reason: `Valor máximo: R$ ${maxBrl}` };
  }
  return { ok: true };
}
