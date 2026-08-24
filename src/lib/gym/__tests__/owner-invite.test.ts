import { describe, it, expect } from "vitest";
import { buildOwnerInviteMessage, buildOwnerClaimUrl } from "../owner-invite";

describe("buildOwnerInviteMessage", () => {
  it("includes first name, gym name, claim URL, and 7-day expiry note", () => {
    const msg = buildOwnerInviteMessage({
      ownerName: "João Silva Santos",
      gymName: "Academia Forma",
      claimUrl: "https://apexy.app/gym/claim/abc123",
    });
    expect(msg).toContain("João");
    expect(msg).toContain("Academia Forma");
    expect(msg).toContain("https://apexy.app/gym/claim/abc123");
    expect(msg).toContain("7 dias");
  });

  it("handles single-name owner", () => {
    const msg = buildOwnerInviteMessage({
      ownerName: "Pedro",
      gymName: "X",
      claimUrl: "https://x.app/gym/claim/t",
    });
    expect(msg).toContain("Pedro");
  });
});

describe("buildOwnerClaimUrl", () => {
  it("namespaces to /gym/claim/", () => {
    expect(buildOwnerClaimUrl("https://apexy.app", "abc123")).toBe(
      "https://apexy.app/gym/claim/abc123",
    );
  });

  it("trims trailing slashes from base", () => {
    expect(buildOwnerClaimUrl("https://apexy.app/", "abc123")).toBe(
      "https://apexy.app/gym/claim/abc123",
    );
  });
});
