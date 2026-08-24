import { describe, it, expect } from "vitest";
import { calculateBundleSplit } from "./split-bundle";
import { parseBundleExternalId, formatBundleExternalId } from "./external-id";
import { computeNextPeriod } from "./subscription-status";

describe("checkout integration — happy path (libs combinadas)", () => {
  it("calcula split de 2 especialistas + parse external_id + período de 30d", () => {
    const split = calculateBundleSplit(
      [
        { doctorId: "d1", priceCents: 12000 },
        { doctorId: "d2", priceCents: 15000 },
      ],
      25,
    );
    expect(split.totalCents).toBe(33750);

    const subId = "a1b2c3d4-e5f6-7890-abcd-ef0123456789";
    const ext = formatBundleExternalId(subId, 1);
    expect(parseBundleExternalId(ext)).toEqual({ subscriptionId: subId, periodN: 1 });

    const period = computeNextPeriod(new Date("2026-06-01T00:00:00Z"));
    expect(period.startDate).toBe("2026-06-01");
    expect(period.endDate).toBe("2026-07-01");
  });

  it("split com 1 especialista + bundle externalId period 5", () => {
    const split = calculateBundleSplit([{ doctorId: "personal-uuid", priceCents: 10000 }], 25);
    expect(split.subtotalSpecialistsCents).toBe(10000);
    expect(split.apexFeeCents).toBe(2500);
    expect(split.totalCents).toBe(12500);

    const ext = formatBundleExternalId("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", 5);
    const parsed = parseBundleExternalId(ext);
    expect(parsed?.periodN).toBe(5);
  });
});
