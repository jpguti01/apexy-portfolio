import { describe, it, expect } from "vitest";
import { buildInviteMessage, buildInviteUrl } from "../whatsapp-invite";

describe("buildInviteUrl", () => {
  it("appends token as path", () => {
    expect(buildInviteUrl("https://apexy.app", "abc123")).toBe("https://apexy.app/claim/abc123");
  });

  it("removes trailing slash from base", () => {
    expect(buildInviteUrl("https://apexy.app/", "abc123")).toBe("https://apexy.app/claim/abc123");
  });
});

describe("buildInviteMessage", () => {
  it("includes member name, gym name, and link", () => {
    const msg = buildInviteMessage({
      memberName: "Maria",
      gymName: "Academia Forma",
      claimUrl: "https://apexy.app/claim/abc123",
    });
    expect(msg).toContain("Maria");
    expect(msg).toContain("Academia Forma");
    expect(msg).toContain("https://apexy.app/claim/abc123");
  });
});
