import { describe, expect, it } from "vitest";
import { buildInstagramProfileHref, normalizeInstagramProfileHandle } from "./instagram-profile";

describe("instagram profile link helpers", () => {
  it("normalizes clean handles and handles with @", () => {
    expect(normalizeInstagramProfileHandle("dramarinasilva")).toBe("dramarinasilva");
    expect(normalizeInstagramProfileHandle("@dramarinasilva")).toBe("dramarinasilva");
  });

  it("accepts Instagram profile URLs pasted in the handle field", () => {
    expect(normalizeInstagramProfileHandle("instagram.com/dra.marina_silva")).toBe("dra.marina_silva");
    expect(normalizeInstagramProfileHandle("https://www.instagram.com/DraMarinaSilva/")).toBe("DraMarinaSilva");
  });

  it("builds the public Instagram profile URL", () => {
    expect(buildInstagramProfileHref("@dramarinasilva")).toBe("https://www.instagram.com/dramarinasilva/");
  });

  it("rejects non-profile URLs and invalid handles", () => {
    expect(normalizeInstagramProfileHandle("https://example.com/dramarinasilva")).toBeNull();
    expect(normalizeInstagramProfileHandle("dra marina")).toBeNull();
    expect(normalizeInstagramProfileHandle("dramarina!")).toBeNull();
    expect(normalizeInstagramProfileHandle("https://instagram.com/reel/abc")).toBeNull();
  });
});
