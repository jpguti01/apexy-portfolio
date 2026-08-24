import { describe, it, expect } from "vitest";
import { effectiveTier } from "../index";

describe("effectiveTier", () => {
  describe("free tier", () => {
    it("retorna 'free' para tier null", () => {
      expect(effectiveTier(null, null)).toBe("free");
    });
    it("retorna 'free' para tier undefined", () => {
      expect(effectiveTier(undefined, null)).toBe("free");
    });
    it("retorna 'free' para tier 'free' independente do expires", () => {
      expect(effectiveTier("free", null)).toBe("free");
      expect(effectiveTier("free", "2099-01-01T00:00:00Z")).toBe("free");
      expect(effectiveTier("free", "2020-01-01T00:00:00Z")).toBe("free");
    });
  });

  describe("Pro tier", () => {
    it("retorna 'pro' quando expires_at no futuro", () => {
      const future = new Date(Date.now() + 24 * 3600_000).toISOString();
      expect(effectiveTier("pro", future)).toBe("pro");
    });
    it("retorna 'free' quando expires_at no passado", () => {
      const past = new Date(Date.now() - 24 * 3600_000).toISOString();
      expect(effectiveTier("pro", past)).toBe("free");
    });
    it("retorna 'pro' quando expires_at é null (legacy)", () => {
      expect(effectiveTier("pro", null)).toBe("pro");
    });
    it("retorna 'pro' quando expires_at é undefined (legacy)", () => {
      expect(effectiveTier("pro", undefined)).toBe("pro");
    });
  });

  describe("Master tier", () => {
    it("retorna 'master' quando expires no futuro", () => {
      const future = new Date(Date.now() + 30 * 24 * 3600_000).toISOString();
      expect(effectiveTier("master", future)).toBe("master");
    });
    it("retorna 'free' quando expires no passado", () => {
      const past = new Date(Date.now() - 1).toISOString();
      expect(effectiveTier("master", past)).toBe("free");
    });
  });

  describe("borda — exatamente agora", () => {
    it("retorna 'free' quando expires_at é exatamente agora (ou ms atrás)", () => {
      const now = new Date(Date.now() - 1).toISOString();
      expect(effectiveTier("pro", now)).toBe("free");
    });
    it("retorna 'pro' quando expires_at está 1ms no futuro", () => {
      const justFuture = new Date(Date.now() + 1000).toISOString();
      expect(effectiveTier("pro", justFuture)).toBe("pro");
    });
  });
});
