import { describe, it, expect } from "vitest";
import { calculateBundleSplit } from "./split-bundle";

describe("calculateBundleSplit", () => {
  it("split simples 1 especialista — 25% fee", () => {
    const result = calculateBundleSplit([
      { doctorId: "d1", priceCents: 10000 },
    ], 25);

    expect(result.subtotalSpecialistsCents).toBe(10000);
    expect(result.apexFeeCents).toBe(2500);
    expect(result.totalCents).toBe(12500);
    expect(result.perSpecialist).toEqual([
      { doctorId: "d1", specialistCents: 10000, apexFeeCents: 2500 },
    ]);
  });

  it("split 2 especialistas — soma e fee proporcional", () => {
    const result = calculateBundleSplit([
      { doctorId: "d1", priceCents: 12000 },
      { doctorId: "d2", priceCents: 15000 },
    ], 25);

    expect(result.subtotalSpecialistsCents).toBe(27000);
    expect(result.apexFeeCents).toBe(6750);
    expect(result.totalCents).toBe(33750);
    expect(result.perSpecialist[0]).toEqual({
      doctorId: "d1", specialistCents: 12000, apexFeeCents: 3000,
    });
    expect(result.perSpecialist[1]).toEqual({
      doctorId: "d2", specialistCents: 15000, apexFeeCents: 3750,
    });
  });

  it("zero especialistas — totais zero", () => {
    const result = calculateBundleSplit([], 25);
    expect(result.totalCents).toBe(0);
    expect(result.perSpecialist).toEqual([]);
  });

  it("arredondamento — Apex pega o remainder", () => {
    const result = calculateBundleSplit([
      { doctorId: "d1", priceCents: 9999 },
    ], 25);
    expect(result.apexFeeCents).toBe(2500);
    expect(result.totalCents).toBe(12499);
  });
});
