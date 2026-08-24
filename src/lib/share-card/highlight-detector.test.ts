import { describe, it, expect } from "vitest";
import { detectHighlight, type DetectorInput } from "./highlight-detector";

const baseInput = (): DetectorInput => ({
  todayCompletion: {
    durationMin: 58,
    totalVolumeKg: 6800,
    planId: "plan-push",
    completedAt: new Date("2026-05-22T10:00:00Z"),
    logsByExercise: {},
  },
  history: {
    bestByExercise: {},
    streakDaysIncludingToday: 1,
    monthlyVolumeBySamePlan: [],
    weeklyMaxDurationMin: 30,
  },
  hr: null,
  patientAgeYears: 30,
});

describe("detectHighlight", () => {
  it("prio 1: PR detectado quando set hoje > best histórico", () => {
    const input = baseInput();
    input.todayCompletion.logsByExercise = {
      "supino": { exerciseName: "Supino Reto", sets: [{ weightKg: 100, reps: 5 }] },
    };
    input.history.bestByExercise = { "supino": 450 };
    const h = detectHighlight(input);
    expect(h.type).toBe("pr");
    expect(h.detail).toContain("Supino Reto");
    expect(h.detail).toMatch(/100/);
  });

  it("prio 2: streak milestone 30 dias", () => {
    const input = baseInput();
    input.history.streakDaysIncludingToday = 30;
    const h = detectHighlight(input);
    expect(h.type).toBe("streak");
    expect(h.label).toContain("30");
  });

  it("prio 2: streak NÃO dispara em dias não-milestone (ex: 15)", () => {
    const input = baseInput();
    input.history.streakDaysIncludingToday = 15;
    const h = detectHighlight(input);
    expect(h.type).not.toBe("streak");
  });

  it("prio 3: maior volume do mês mesmo split", () => {
    const input = baseInput();
    input.history.monthlyVolumeBySamePlan = [5000, 4800, 5200];
    const h = detectHighlight(input);
    expect(h.type).toBe("volume_month");
  });

  it("prio 4: Z4+ sustentado ≥ 30min", () => {
    const input = baseInput();
    input.hr = { avgBpm: 165, maxBpm: 180, z4Minutes: 32 };
    const h = detectHighlight(input);
    expect(h.type).toBe("hr_zone4");
  });

  it("prio 5: maior treino da semana", () => {
    const input = baseInput();
    const h = detectHighlight(input);
    expect(h.type).toBe("duration_week");
  });

  it("prio 6: fallback genérico", () => {
    const input = baseInput();
    input.history.weeklyMaxDurationMin = 90;
    const h = detectHighlight(input);
    expect(h.type).toBe("generic");
  });

  it("PR ganha de streak quando ambos disparam", () => {
    const input = baseInput();
    input.todayCompletion.logsByExercise = {
      "supino": { exerciseName: "Supino", sets: [{ weightKg: 100, reps: 5 }] },
    };
    input.history.bestByExercise = { "supino": 450 };
    input.history.streakDaysIncludingToday = 30;
    const h = detectHighlight(input);
    expect(h.type).toBe("pr");
  });

  it("PR ignorado se exerciseId não existe em bestByExercise (primeiro registro)", () => {
    const input = baseInput();
    input.todayCompletion.logsByExercise = {
      "novo-exercicio": { exerciseName: "Novo", sets: [{ weightKg: 100, reps: 5 }] },
    };
    const h = detectHighlight(input);
    expect(h.type).not.toBe("pr");
  });
});
