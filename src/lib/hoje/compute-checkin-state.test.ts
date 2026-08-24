import { describe, it, expect } from "vitest";
import { computeCheckinState, type RawCheckin } from "./compute-checkin-state";

describe("computeCheckinState", () => {
  it("returns kind=not-done when checkin is null", () => {
    expect(computeCheckinState(null)).toEqual({ kind: "not-done" });
  });

  it("returns kind=done with mood/weight when checkin exists", () => {
    const checkin: RawCheckin = { mood: "good", weight_kg: 78.5 };
    expect(computeCheckinState(checkin)).toEqual({
      kind: "done",
      mood: "good",
      weightKg: 78.5,
    });
  });

  it("returns kind=done with null weight when weight_kg is null", () => {
    const checkin: RawCheckin = { mood: "neutral", weight_kg: null };
    const result = computeCheckinState(checkin);
    expect(result.kind).toBe("done");
    if (result.kind === "done") {
      expect(result.mood).toBe("neutral");
      expect(result.weightKg).toBeNull();
    }
  });

  it("ignores mood values outside good|neutral|bad", () => {
    const checkin: RawCheckin = { mood: "happy" as unknown as RawCheckin["mood"], weight_kg: null };
    const result = computeCheckinState(checkin);
    if (result.kind === "done") {
      expect(result.mood).toBeNull();
    }
  });
});
