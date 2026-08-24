import { describe, it, expect } from "vitest";
import {
  computeInvitationExpiry,
  classifyInvitationState,
  type InvitationRow,
} from "@/lib/invitations/lifecycle";

describe("invitation lifecycle", () => {
  it("expiry is now + 30 days", () => {
    const before = Date.now();
    const exp = computeInvitationExpiry().getTime();
    const after = Date.now();
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    expect(exp - before).toBeGreaterThanOrEqual(thirtyDays - 1000);
    expect(exp - after).toBeLessThanOrEqual(thirtyDays + 1000);
  });

  it("classifies active invitation", () => {
    const inv: InvitationRow = {
      consumed_at: null,
      superseded_at: null,
      expires_at: new Date(Date.now() + 60_000).toISOString(),
    };
    expect(classifyInvitationState(inv)).toBe("active");
  });

  it("classifies consumed (priority over superseded and expired)", () => {
    const inv: InvitationRow = {
      consumed_at: new Date().toISOString(),
      superseded_at: new Date().toISOString(),
      expires_at: new Date(Date.now() - 60_000).toISOString(),
    };
    expect(classifyInvitationState(inv)).toBe("consumed");
  });

  it("classifies superseded (priority over expired)", () => {
    const inv: InvitationRow = {
      consumed_at: null,
      superseded_at: new Date().toISOString(),
      expires_at: new Date(Date.now() - 60_000).toISOString(),
    };
    expect(classifyInvitationState(inv)).toBe("superseded");
  });

  it("classifies expired", () => {
    const inv: InvitationRow = {
      consumed_at: null,
      superseded_at: null,
      expires_at: new Date(Date.now() - 60_000).toISOString(),
    };
    expect(classifyInvitationState(inv)).toBe("expired");
  });

  it("classifies just-expired (boundary at exact now)", () => {
    const inv: InvitationRow = {
      consumed_at: null,
      superseded_at: null,
      expires_at: new Date(Date.now()).toISOString(),
    };
    expect(classifyInvitationState(inv)).toBe("expired");
  });
});
