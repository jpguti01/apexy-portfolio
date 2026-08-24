import { describe, it, expect, beforeEach } from "vitest";
import { saveSession, loadSession, clearSession, sessionKey } from "./persist";
import type { SessionState } from "./types";

const PLAN_ID = "plan-test";

const sampleState: SessionState = {
  planId: PLAN_ID,
  exercises: [],
  currentIndex: 0,
  startedAt: "2026-05-14T10:00:00Z",
  logs: { "ex-1": [{ setNumber: 1, weightKg: 60, reps: 10, loggedAt: "2026-05-14T10:01:00Z" }] },
  restTimer: { active: false, secondsLeft: 0, durationDefault: 60, targetEndTime: null },
  status: "executing",
  bottomSheetSnap: "compact",
  transitionEndTime: null,
};

beforeEach(() => {
  localStorage.clear();
});

describe("sessionKey", () => {
  it("returns the namespaced key", () => {
    expect(sessionKey("foo")).toBe("apex-session-foo");
  });
});

describe("saveSession", () => {
  it("writes JSON to localStorage under apex-session-${planId}", () => {
    saveSession(PLAN_ID, sampleState);
    const raw = localStorage.getItem(sessionKey(PLAN_ID));
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!).planId).toBe(PLAN_ID);
  });
});

describe("loadSession", () => {
  it("reads + parses a saved session", () => {
    saveSession(PLAN_ID, sampleState);
    const loaded = loadSession(PLAN_ID);
    expect(loaded).not.toBeNull();
    expect(loaded?.planId).toBe(PLAN_ID);
    expect(loaded?.logs["ex-1"]).toHaveLength(1);
  });

  it("returns null when no key exists", () => {
    expect(loadSession("missing")).toBeNull();
  });

  it("returns null when JSON is corrupt", () => {
    localStorage.setItem(sessionKey(PLAN_ID), "{not valid json");
    expect(loadSession(PLAN_ID)).toBeNull();
  });
});

describe("clearSession", () => {
  it("removes the key", () => {
    saveSession(PLAN_ID, sampleState);
    clearSession(PLAN_ID);
    expect(localStorage.getItem(sessionKey(PLAN_ID))).toBeNull();
  });

  it("no-op when key missing", () => {
    expect(() => clearSession("missing")).not.toThrow();
  });
});
