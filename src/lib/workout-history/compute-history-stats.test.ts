import { describe, it, expect } from "vitest";
import { computeHistoryStats } from "./compute-history-stats";
import type { LogsJsonReadonly } from "./types";

function makeCompletion(completed_at: string, logs?: LogsJsonReadonly) {
  return {
    completed_at,
    logs_json: logs ?? null,
  };
}

function setLog(weightKg: number, reps: number) {
  return { setNumber: 1, weightKg, reps, loggedAt: "2026-05-14T10:00:00Z" };
}

describe("computeHistoryStats", () => {
  it("returns zero stats when no completions", () => {
    const stats = computeHistoryStats({
      completions: [],
      today: new Date("2026-05-14T12:00:00Z"),
    });
    expect(stats).toEqual({ streak: 0, weekSessions: 0, weekVolume: 0 });
  });

  it("counts consecutive days for streak (today + 2 prev = 3)", () => {
    const stats = computeHistoryStats({
      completions: [
        makeCompletion("2026-05-14T20:00:00Z"),
        makeCompletion("2026-05-13T20:00:00Z"),
        makeCompletion("2026-05-12T20:00:00Z"),
      ],
      today: new Date("2026-05-14T22:00:00Z"),
    });
    expect(stats.streak).toBe(3);
  });

  it("streak breaks when there is a gap > 1 day", () => {
    const stats = computeHistoryStats({
      completions: [
        makeCompletion("2026-05-14T20:00:00Z"),
        makeCompletion("2026-05-13T20:00:00Z"),
        makeCompletion("2026-05-10T20:00:00Z"), // gap
      ],
      today: new Date("2026-05-14T22:00:00Z"),
    });
    expect(stats.streak).toBe(2);
  });

  it("streak counts from yesterday when today has none (grace = 1 day)", () => {
    const stats = computeHistoryStats({
      completions: [
        makeCompletion("2026-05-13T20:00:00Z"),
        makeCompletion("2026-05-12T20:00:00Z"),
      ],
      today: new Date("2026-05-14T22:00:00Z"),
    });
    expect(stats.streak).toBe(2);
  });

  it("counts sessions since Monday of current week", () => {
    // Today is Thursday 2026-05-14. Monday is 2026-05-11.
    const stats = computeHistoryStats({
      completions: [
        makeCompletion("2026-05-14T20:00:00Z"),  // Thursday — in week
        makeCompletion("2026-05-12T20:00:00Z"),  // Tuesday — in week
        makeCompletion("2026-05-10T20:00:00Z"),  // Sunday — out (Sunday previous week, since week starts Monday)
      ],
      today: new Date("2026-05-14T22:00:00Z"),
    });
    expect(stats.weekSessions).toBe(2);
  });

  it("computes weekVolume from logs_json (sum weight*reps)", () => {
    const stats = computeHistoryStats({
      completions: [
        makeCompletion("2026-05-14T20:00:00Z", {
          "ex-1": [setLog(60, 10), setLog(60, 8)],
        }),
        makeCompletion("2026-05-12T20:00:00Z", {
          "ex-2": [setLog(80, 5)],
        }),
      ],
      today: new Date("2026-05-14T22:00:00Z"),
    });
    // 60*10 + 60*8 + 80*5 = 600 + 480 + 400 = 1480
    expect(stats.weekVolume).toBe(1480);
  });
});
