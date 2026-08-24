import { describe, it, expect } from "vitest";
import { computeRetentionMetrics } from "../retention";

const NOW = new Date("2026-05-16T12:00:00Z");
const days = (n: number) => new Date(NOW.getTime() - n * 86400_000).toISOString();

describe("computeRetentionMetrics", () => {
  it("computes adoption rate as %members with last_seen_at not null", () => {
    const members = [
      { id: "1", status: "active", last_seen_at: days(2), joined_at: days(30) },
      { id: "2", status: "active", last_seen_at: null, joined_at: days(30) },
      { id: "3", status: "active", last_seen_at: days(40), joined_at: days(60) },
      { id: "4", status: "active", last_seen_at: days(5), joined_at: days(30) },
    ];
    const m = computeRetentionMetrics(members, NOW);
    expect(m.totalMembers).toBe(4);
    expect(m.appActiveCount).toBe(2); // last_seen within 7 days
    expect(m.appInstalledCount).toBe(3); // any last_seen_at
    expect(m.adoptionRatePct).toBe(75);
    expect(m.weeklyActiveRatePct).toBe(50);
  });

  it("returns 0 ratios when no members", () => {
    const m = computeRetentionMetrics([], NOW);
    expect(m.totalMembers).toBe(0);
    expect(m.adoptionRatePct).toBe(0);
    expect(m.weeklyActiveRatePct).toBe(0);
  });

  it("computes churn diff between app-active and app-inactive", () => {
    const members = [
      // app-active (last_seen ≤7d): 4 ativos status, 0 inativos status → 0% churn
      { id: "a1", status: "active", last_seen_at: days(2), joined_at: days(60) },
      { id: "a2", status: "active", last_seen_at: days(3), joined_at: days(60) },
      { id: "a3", status: "active", last_seen_at: days(1), joined_at: days(60) },
      { id: "a4", status: "active", last_seen_at: days(5), joined_at: days(60) },
      // app-inactive (sem last_seen): 1 ativo, 1 inativo → 50% churn
      { id: "i1", status: "active", last_seen_at: null, joined_at: days(60) },
      { id: "i2", status: "inactive", last_seen_at: null, joined_at: days(60) },
    ];
    const m = computeRetentionMetrics(members, NOW);
    expect(m.appActiveChurnPct).toBe(0);
    expect(m.appInactiveChurnPct).toBe(50);
    expect(m.churnDiffPct).toBe(50);
  });
});
