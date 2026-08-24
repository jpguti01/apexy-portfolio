import { describe, expect, it } from "vitest";
import {
  buildPatientIntelligenceSnapshot,
  computeConsistencyScore,
  computeDataCompletenessScore,
  computeRecoveryScore,
} from "./scoring";
import type { DailyPatientFact } from "./types";

const baseFact: DailyPatientFact = {
  patientId: "patient-1",
  assignedDoctorId: "doctor-1",
  factDate: "2026-08-01",
  checkinDone: true,
  trained: true,
  followedPlan: true,
  weightKg: 80,
  sleepHours: 7.5,
  sleepScore: 78,
  recoveryScore: 80,
  restingHrBpm: 58,
  steps: 8500,
  mealsCompleted: 3,
  workoutsCompleted: 1,
  workoutMinutes: 45,
  foodLogs: 1,
  connectedBiometricsCount: 2,
  connectedSleepCount: 1,
};

function fact(day: number, patch: Partial<DailyPatientFact> = {}): DailyPatientFact {
  return {
    ...baseFact,
    factDate: `2026-08-${String(day).padStart(2, "0")}`,
    ...patch,
  };
}

describe("Apexy intelligence scoring", () => {
  it("scores a consistent patient as strong without safety signals", () => {
    const facts = Array.from({ length: 7 }, (_, i) => fact(i + 4));

    const snapshot = buildPatientIntelligenceSnapshot(facts, { today: "2026-08-10" });

    expect(snapshot?.insightLevel).toBe("strong");
    expect(snapshot?.recommendationKey).toBe("progression_ok");
    expect(snapshot?.safetySignals).toHaveLength(0);
    expect(snapshot?.longevityScore).toBeGreaterThanOrEqual(75);
  });

  it("flags low recovery and recommends a recovery day", () => {
    const facts = Array.from({ length: 7 }, (_, i) =>
      fact(i + 4, {
        recoveryScore: i >= 4 ? 35 : 58,
        sleepScore: i >= 4 ? 38 : 60,
        sleepHours: i >= 4 ? 5.2 : 6.5,
      }),
    );

    const snapshot = buildPatientIntelligenceSnapshot(facts, { today: "2026-08-10" });

    expect(snapshot?.insightLevel).toBe("watch");
    expect(snapshot?.recommendationKey).toBe("recovery_day");
    expect(snapshot?.safetySignals.some((s) => s.signalKey === "low_recovery_3d")).toBe(true);
  });

  it("flags rapid weight shifts", () => {
    const facts = [
      fact(1, { weightKg: 80 }),
      fact(4, { weightKg: 81 }),
      fact(7, { weightKg: 83 }),
      fact(10, { weightKg: 84.5 }),
    ];

    const snapshot = buildPatientIntelligenceSnapshot(facts, { today: "2026-08-10" });

    expect(snapshot?.safetySignals.some((s) => s.signalKey === "rapid_weight_shift_14d")).toBe(
      true,
    );
  });

  it("keeps sparse data as insufficient", () => {
    const facts = [
      fact(8, {
        checkinDone: false,
        trained: false,
        followedPlan: false,
        weightKg: null,
        sleepHours: null,
        sleepScore: null,
        recoveryScore: null,
        restingHrBpm: null,
        steps: null,
        mealsCompleted: 0,
        workoutsCompleted: 0,
        foodLogs: 0,
        connectedBiometricsCount: 0,
        connectedSleepCount: 0,
      }),
    ];

    expect(computeDataCompletenessScore(facts)).toBe(0);
    expect(computeConsistencyScore(facts)).toBe(0);
    expect(computeRecoveryScore(facts)).toBe(55);

    const snapshot = buildPatientIntelligenceSnapshot(facts, { today: "2026-08-10" });
    expect(snapshot?.insightLevel).toBe("insufficient");
    expect(snapshot?.recommendationKey).toBe("capture_data");
  });
});
