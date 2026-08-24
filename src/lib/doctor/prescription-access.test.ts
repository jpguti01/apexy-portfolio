import { describe, it, expect } from "vitest";
import { getAllowedPrescriptionTabs, isPrescriptionAllowed, PRESCRIPTION_ACCESS } from "./prescription-access";
import { SPECIALTIES } from "./specialist-apps";

describe("prescription-access", () => {
  it("nutricionista vê só nutrition", () => {
    expect(getAllowedPrescriptionTabs("nutricionista")).toEqual(["nutrition"]);
  });

  it("personal_trainer vê só workout", () => {
    expect(getAllowedPrescriptionTabs("personal_trainer")).toEqual(["workout"]);
  });

  it("medico vê ambas", () => {
    expect(getAllowedPrescriptionTabs("medico")).toEqual(["nutrition", "workout"]);
  });

  it("fisioterapeuta vê só workout", () => {
    expect(getAllowedPrescriptionTabs("fisioterapeuta")).toEqual(["workout"]);
  });

  it("psicologo não vê nenhuma", () => {
    expect(getAllowedPrescriptionTabs("psicologo")).toEqual([]);
  });

  it("null/unknown cai em general (permissivo)", () => {
    expect(getAllowedPrescriptionTabs(null)).toEqual(["nutrition", "workout"]);
    expect(getAllowedPrescriptionTabs("dentista")).toEqual(["nutrition", "workout"]);
  });

  it("PRESCRIPTION_ACCESS cobre todas as SPECIALTIES + general", () => {
    const expected = new Set(["general", ...SPECIALTIES.map(s => s.value)]);
    const actual = new Set(Object.keys(PRESCRIPTION_ACCESS));
    expect(actual).toEqual(expected);
  });

  it("isPrescriptionAllowed — nutricionista pode nutrition, não workout", () => {
    expect(isPrescriptionAllowed("nutricionista", "nutrition")).toBe(true);
    expect(isPrescriptionAllowed("nutricionista", "workout")).toBe(false);
  });

  it("isPrescriptionAllowed — psicologo não pode nenhuma", () => {
    expect(isPrescriptionAllowed("psicologo", "nutrition")).toBe(false);
    expect(isPrescriptionAllowed("psicologo", "workout")).toBe(false);
  });

  it("isPrescriptionAllowed — null/general pode ambas", () => {
    expect(isPrescriptionAllowed(null, "nutrition")).toBe(true);
    expect(isPrescriptionAllowed(null, "workout")).toBe(true);
  });
});
