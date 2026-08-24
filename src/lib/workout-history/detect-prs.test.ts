import { describe, it, expect } from "vitest";
import { detectPrs } from "./detect-prs";
import type { LogsJsonReadonly } from "./types";

function setLog(setNumber: number, weightKg: number, reps: number) {
  return { setNumber, weightKg, reps, loggedAt: "2026-05-14T10:00:00Z" };
}

describe("detectPrs", () => {
  it("marks PR when there is no historical record for that exercise", () => {
    const current: LogsJsonReadonly = {
      "ex-1": [setLog(1, 80, 10), setLog(2, 80, 8)],
    };
    const prs = detectPrs({
      currentLogs: current,
      historicalCompletions: [],
      currentCompletionId: "c-now",
    });
    expect(prs.get("ex-1")?.isPr).toBe(true);
    expect(prs.get("ex-1")?.weightKg).toBe(80);
    expect(prs.get("ex-1")?.reps).toBe(10);
  });

  it("does NOT mark PR when current ties historical max (strict >)", () => {
    const current: LogsJsonReadonly = {
      "ex-1": [setLog(1, 80, 10)],
    };
    const historical = [
      { id: "c-old", logs_json: { "ex-1": [setLog(1, 80, 10)] } },
    ];
    const prs = detectPrs({
      currentLogs: current,
      historicalCompletions: historical,
      currentCompletionId: "c-now",
    });
    expect(prs.get("ex-1")?.isPr).toBe(false);
  });

  it("marks PR when current score (weight*reps) > historical max", () => {
    const current: LogsJsonReadonly = {
      // 60*15 = 900 > 80*10 = 800
      "ex-1": [setLog(1, 60, 15)],
    };
    const historical = [
      { id: "c-old", logs_json: { "ex-1": [setLog(1, 80, 10)] } },
    ];
    const prs = detectPrs({
      currentLogs: current,
      historicalCompletions: historical,
      currentCompletionId: "c-now",
    });
    expect(prs.get("ex-1")?.isPr).toBe(true);
  });

  it("excludes currentCompletionId from historical comparison", () => {
    const current: LogsJsonReadonly = {
      "ex-1": [setLog(1, 80, 10)],
    };
    const historical = [
      // Same completion id as current → must be ignored
      { id: "c-now", logs_json: { "ex-1": [setLog(1, 100, 12)] } },
    ];
    const prs = detectPrs({
      currentLogs: current,
      historicalCompletions: historical,
      currentCompletionId: "c-now",
    });
    // historical effectively empty → current is PR
    expect(prs.get("ex-1")?.isPr).toBe(true);
  });
});
