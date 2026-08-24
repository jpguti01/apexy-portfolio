import { describe, it, expect, vi, beforeEach } from "vitest";
import { checkDraftQuota, DRAFT_DAILY_QUOTA_DEFAULT } from "@/lib/patient-drafts/quota";

function mockRpcOk(count: number) {
  return {
    rpc: vi.fn().mockResolvedValue({ data: count, error: null }),
  };
}

function mockRpcError(message: string) {
  return {
    rpc: vi.fn().mockResolvedValue({ data: null, error: { message } }),
  };
}

describe("draft daily quota", () => {
  beforeEach(() => {
    delete process.env.DRAFT_DAILY_QUOTA;
  });

  it("default limit is 30", () => {
    expect(DRAFT_DAILY_QUOTA_DEFAULT).toBe(30);
  });

  it("ok when count below limit", async () => {
    const supabase = mockRpcOk(5);
     
    const r = await checkDraftQuota(supabase as any, "doctor-1");
    expect(r.allowed).toBe(true);
    expect(r.used).toBe(5);
    expect(r.limit).toBe(30);
  });

  it("blocked when count equals limit", async () => {
    const supabase = mockRpcOk(30);
     
    const r = await checkDraftQuota(supabase as any, "doctor-1");
    expect(r.allowed).toBe(false);
  });

  it("blocked when count above limit (defensive)", async () => {
    const supabase = mockRpcOk(35);
     
    const r = await checkDraftQuota(supabase as any, "doctor-1");
    expect(r.allowed).toBe(false);
  });

  it("respects DRAFT_DAILY_QUOTA env var", async () => {
    process.env.DRAFT_DAILY_QUOTA = "5";
    const supabase = mockRpcOk(4);
     
    const r = await checkDraftQuota(supabase as any, "doctor-1");
    expect(r.limit).toBe(5);
    expect(r.allowed).toBe(true);
  });

  it("falls back to default if env var is invalid", async () => {
    process.env.DRAFT_DAILY_QUOTA = "not-a-number";
    const supabase = mockRpcOk(0);
     
    const r = await checkDraftQuota(supabase as any, "doctor-1");
    expect(r.limit).toBe(30);
  });

  it("falls back to default if env var is zero or negative", async () => {
    process.env.DRAFT_DAILY_QUOTA = "0";
    const supabase = mockRpcOk(0);
     
    let r = await checkDraftQuota(supabase as any, "doctor-1");
    expect(r.limit).toBe(30);

    process.env.DRAFT_DAILY_QUOTA = "-5";
     
    r = await checkDraftQuota(supabase as any, "doctor-1");
    expect(r.limit).toBe(30);
  });

  it("treats null RPC data as 0 used", async () => {
    const supabase = { rpc: vi.fn().mockResolvedValue({ data: null, error: null }) };
     
    const r = await checkDraftQuota(supabase as any, "doctor-1");
    expect(r.used).toBe(0);
    expect(r.allowed).toBe(true);
  });

  it("throws on RPC error", async () => {
    const supabase = mockRpcError("rpc unavailable");
    await expect(
       
      checkDraftQuota(supabase as any, "doctor-1")
    ).rejects.toThrow(/rpc unavailable/);
  });
});
