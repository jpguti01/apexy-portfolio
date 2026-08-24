import { describe, it, expect } from "vitest";
import { formatBundleExternalId, parseBundleExternalId } from "./external-id";

describe("formatBundleExternalId", () => {
  it("formata sub uuid + period n", () => {
    expect(formatBundleExternalId("a1b2c3d4-e5f6-7890-abcd-ef0123456789", 1))
      .toBe("bundle_a1b2c3d4-e5f6-7890-abcd-ef0123456789_1");
  });
});

describe("parseBundleExternalId", () => {
  it("parseia ID válido", () => {
    const r = parseBundleExternalId("bundle_a1b2c3d4-e5f6-7890-abcd-ef0123456789_3");
    expect(r).toEqual({
      subscriptionId: "a1b2c3d4-e5f6-7890-abcd-ef0123456789",
      periodN: 3,
    });
  });
  it("retorna null pra ID sub_pro_* (subscription antiga)", () => {
    expect(parseBundleExternalId("sub_pro_a1b2c3d4-e5f6-7890-abcd-ef0123456789_1")).toBeNull();
  });
  it("retorna null pra string vazia/null", () => {
    expect(parseBundleExternalId(null)).toBeNull();
    expect(parseBundleExternalId("")).toBeNull();
  });
  it("retorna null pra formato inválido", () => {
    expect(parseBundleExternalId("bundle_not-a-uuid_1")).toBeNull();
  });
});
