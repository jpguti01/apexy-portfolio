import { describe, it, expect } from "vitest";
import {
  ACQUISITION_COOKIE,
  ACQUISITION_TTL_SECONDS,
  parseAcquisitionSource,
} from "./attribution";

describe("parseAcquisitionSource", () => {
  it("aceita marketplace, vitrine e direct", () => {
    expect(parseAcquisitionSource("marketplace")).toBe("marketplace");
    expect(parseAcquisitionSource("vitrine")).toBe("vitrine");
    expect(parseAcquisitionSource("direct")).toBe("direct");
  });

  it("retorna direct para valor desconhecido, nulo ou undefined", () => {
    expect(parseAcquisitionSource(null)).toBe("direct");
    expect(parseAcquisitionSource(undefined)).toBe("direct");
    expect(parseAcquisitionSource("")).toBe("direct");
    expect(parseAcquisitionSource("hack")).toBe("direct");
  });

  it("expoe TTL de 30 dias", () => {
    expect(ACQUISITION_TTL_SECONDS).toBe(60 * 60 * 24 * 30);
  });

  it("expoe nome do cookie", () => {
    expect(ACQUISITION_COOKIE).toBe("apex_acq_source");
  });
});
