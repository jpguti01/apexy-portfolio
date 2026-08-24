import { describe, expect, it } from "vitest";
import { resolvePayoutEligibility } from "./generate-payouts";
import { DEFAULT_PAYOUT_MINIMUM_CENTS } from "./settings";

describe("resolvePayoutEligibility", () => {
  it("keeps balance in Apexy when automatic payouts are paused", () => {
    expect(
      resolvePayoutEligibility({
        payoutPixKey: "12345678901",
        payoutAutoEnabled: false,
        payoutMinimumCents: DEFAULT_PAYOUT_MINIMUM_CENTS,
        totalSpecialistCents: 5000,
      }),
    ).toEqual({
      eligible: false,
      minimumCents: DEFAULT_PAYOUT_MINIMUM_CENTS,
      reason: "automatic_payout_disabled",
    });
  });

  it("requires a PIX key before creating an automatic payout", () => {
    expect(
      resolvePayoutEligibility({
        payoutPixKey: null,
        payoutAutoEnabled: true,
        payoutMinimumCents: DEFAULT_PAYOUT_MINIMUM_CENTS,
        totalSpecialistCents: 5000,
      }),
    ).toEqual({ eligible: false, minimumCents: DEFAULT_PAYOUT_MINIMUM_CENTS, reason: "missing_pix_key" });
  });

  it("accumulates balance until the configured minimum is reached", () => {
    expect(
      resolvePayoutEligibility({
        payoutPixKey: "12345678901",
        payoutAutoEnabled: true,
        payoutMinimumCents: 10000,
        totalSpecialistCents: 9900,
      }),
    ).toEqual({ eligible: false, minimumCents: 10000, reason: "below_minimum" });
  });

  it("treats legacy doctors as automatic payout enabled with the platform default minimum", () => {
    expect(
      resolvePayoutEligibility({
        payoutPixKey: "12345678901",
        payoutAutoEnabled: null,
        payoutMinimumCents: null,
        totalSpecialistCents: DEFAULT_PAYOUT_MINIMUM_CENTS,
      }),
    ).toEqual({ eligible: true, minimumCents: DEFAULT_PAYOUT_MINIMUM_CENTS });
  });

  it("uses the exact configured minimum when the specialist changes it", () => {
    expect(
      resolvePayoutEligibility({
        payoutPixKey: "12345678901",
        payoutAutoEnabled: true,
        payoutMinimumCents: 5000,
        totalSpecialistCents: 4999,
      }),
    ).toEqual({ eligible: false, minimumCents: 5000, reason: "below_minimum" });
  });
});
