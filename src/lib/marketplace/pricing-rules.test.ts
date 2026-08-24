import { describe, it, expect, vi } from "vitest";
import { getPricingRule } from "./pricing-rules";

const mockSupabase = (rule: unknown) => ({
  from: () => ({
    select: () => ({
      eq: () => ({
        maybeSingle: vi.fn().mockResolvedValue({ data: rule, error: null }),
      }),
    }),
  }),
}) as never;

describe("getPricingRule", () => {
  it("retorna a regra quando especialidade existe", async () => {
    const rule = {
      specialty: "nutricionista",
      display_name: "Nutricionista",
      min_price_cents: 8000,
      max_price_cents: 30000,
      platform_fee_pct: 25,
      active: true,
    };
    const result = await getPricingRule(mockSupabase(rule), "nutricionista");
    expect(result).toEqual(rule);
  });

  it("retorna null quando especialidade não existe", async () => {
    const result = await getPricingRule(mockSupabase(null), "inexistente");
    expect(result).toBeNull();
  });
});
