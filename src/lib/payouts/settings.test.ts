import { describe, expect, it } from "vitest";
import { normalizePayoutSettings, payoutSettingsFromAuditToolInput } from "./settings";

describe("payout settings audit fallback", () => {
  it("reads the latest saved automatic payout rule from audit JSON", () => {
    const raw = payoutSettingsFromAuditToolInput({
      after: {
        auto_enabled: true,
        minimum_cents: 5000,
      },
    });

    expect(normalizePayoutSettings(raw)).toEqual({
      autoEnabled: true,
      minimumCents: 5000,
    });
  });

  it("ignores unrelated audit payloads", () => {
    expect(payoutSettingsFromAuditToolInput({ after: { pix_key_type: "cpf" } })).toBeNull();
  });
});
