import { describe, it, expect } from "vitest";
import {
  computeValidUntil, DURATION_PRESETS,
} from "@/components/doctor/prescription-builder/shared/validity-chips";

describe("ValidityChips helpers", () => {
  it("DURATION_PRESETS tem chave 30 (default nutri)", () => {
    expect(DURATION_PRESETS.find((p) => p.days === 30)).toBeDefined();
  });
  it("DURATION_PRESETS tem chave 60 (default treino)", () => {
    expect(DURATION_PRESETS.find((p) => p.days === 60)).toBeDefined();
  });
  it("computeValidUntil(2026-04-30, 30) = 2026-05-30", () => {
    expect(computeValidUntil("2026-04-30", 30)).toBe("2026-05-30");
  });
  it("computeValidUntil(2026-12-15, 30) atravessa virada de ano", () => {
    expect(computeValidUntil("2026-12-15", 30)).toBe("2027-01-14");
  });
  it("computeValidUntil(start, null) retorna null (sem fim)", () => {
    expect(computeValidUntil("2026-04-30", null)).toBeNull();
  });
  it("computeValidUntil com start vazio retorna null", () => {
    expect(computeValidUntil("", 30)).toBeNull();
  });
});
