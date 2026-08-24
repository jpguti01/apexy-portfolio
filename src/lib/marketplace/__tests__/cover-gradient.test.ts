import { describe, it, expect } from "vitest";
import { gradientFromSlug } from "../cover-gradient";

describe("gradientFromSlug", () => {
  it("retorna string CSS linear-gradient", () => {
    const r = gradientFromSlug("dra-ana");
    expect(r).toMatch(/^linear-gradient\(135deg, hsl\(\d+ \d+% \d+%\), hsl\(\d+ \d+% \d+%\)\)$/);
  });

  it("é determinístico (mesmo slug → mesmo gradient)", () => {
    expect(gradientFromSlug("dra-ana")).toBe(gradientFromSlug("dra-ana"));
  });

  it("slugs diferentes geram gradients diferentes", () => {
    expect(gradientFromSlug("dra-ana")).not.toBe(gradientFromSlug("dr-bruno"));
  });

  it("aceita string vazia sem crashar", () => {
    expect(() => gradientFromSlug("")).not.toThrow();
  });
});
