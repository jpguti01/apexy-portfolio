import { describe, expect, it } from "vitest";
import {
  evaluatePasswordStrength,
  getLocalPasswordPolicyFailure,
  hasObviousPasswordPattern,
} from "./password-strength";

describe("password strength", () => {
  it("requires length, all four character classes, and no obvious pattern", () => {
    const result = evaluatePasswordStrength("UniqueEnough1!");

    expect(result.isPolicyCompliant).toBe(true);
    expect(result.characterClasses).toBe(4);
    expect(result.score).toBeGreaterThanOrEqual(4);
    expect(result.requirements.every((item) => item.met)).toBe(true);
  });

  it("flags short, missing-class, and obvious passwords with policy-compatible codes", () => {
    expect(getLocalPasswordPolicyFailure("Short1!")).toBe("password_too_short");
    expect(getLocalPasswordPolicyFailure("alllowercasepassword")).toBe("password_too_simple");
    expect(getLocalPasswordPolicyFailure("Apexy2026!Safe")).toBe("password_too_simple");
    expect(getLocalPasswordPolicyFailure("UniqueEnough1!")).toBeNull();
  });

  it("detects common terms, repeated characters, and keyboard sequences", () => {
    expect(hasObviousPasswordPattern("Password123!Safe")).toBe(true);
    expect(hasObviousPasswordPattern("AAAAunique1!")).toBe(true);
    expect(hasObviousPasswordPattern("QwertySafe1!")).toBe(true);
    expect(hasObviousPasswordPattern("Saffron-River-81")).toBe(false);
  });
});
