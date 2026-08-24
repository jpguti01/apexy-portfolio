import { describe, expect, it } from "vitest";
import { calculateSplit, SPLIT_PERCENTAGES } from "../split-calculation";

describe("SPLIT_PERCENTAGES", () => {
  it("Pro patient fallback mirrors R$149: R$110 specialist / R$39 Apex", () => {
    expect(SPLIT_PERCENTAGES.subscription_pro).toEqual({ specialist: 110 / 149, apex: 39 / 149 });
  });

  it("Master Duo fallback mirrors one R$149.50 seat: R$110 specialist / R$39.50 Apex", () => {
    expect(SPLIT_PERCENTAGES.subscription_master).toEqual({
      specialist: 110 / 149.5,
      apex: 39.5 / 149.5,
    });
  });

  it("Consultation: 85% specialist / 15% Apex commission", () => {
    expect(SPLIT_PERCENTAGES.consultation).toEqual({ specialist: 0.85, apex: 0.15 });
  });
});

describe("calculateSplit", () => {
  it("Pro R$149 -> R$110 spec + R$39 Apex", () => {
    const result = calculateSplit("subscription_pro", 149_00);
    expect(result.specialistCents).toBe(110_00);
    expect(result.apexCents).toBe(39_00);
    expect(result.specialistCents + result.apexCents).toBe(149_00);
  });

  it("Master Duo seat R$149.50 -> R$110 spec + R$39.50 Apex", () => {
    const result = calculateSplit("subscription_master", 149_50);
    expect(result.specialistCents).toBe(110_00);
    expect(result.apexCents).toBe(39_50);
    expect(result.specialistCents + result.apexCents).toBe(149_50);
  });

  it("Consultation R$120 -> R$102 spec + R$18 Apex", () => {
    const result = calculateSplit("consultation", 120_00);
    expect(result.specialistCents).toBe(102_00);
    expect(result.apexCents).toBe(18_00);
    expect(result.specialistCents + result.apexCents).toBe(120_00);
  });

  it("Round-trip preserves total without float drift", () => {
    for (const gross of [49_00, 79_00, 99_00, 149_00, 149_50, 199_00, 250_00, 333_33]) {
      const pro = calculateSplit("subscription_pro", gross);
      expect(pro.specialistCents + pro.apexCents).toBe(gross);
      const master = calculateSplit("subscription_master", gross);
      expect(master.specialistCents + master.apexCents).toBe(gross);
    }
  });

  it("Zero gross = zero split", () => {
    expect(calculateSplit("subscription_pro", 0)).toEqual({ specialistCents: 0, apexCents: 0 });
  });

  it("Apex keeps the rounding remainder", () => {
    const result = calculateSplit("subscription_pro", 33);
    expect(result.specialistCents).toBe(24);
    expect(result.apexCents).toBe(9);
  });
});
