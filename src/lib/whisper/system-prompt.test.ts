import { describe, it, expect } from "vitest";
import { buildSystemPrompt, type BuildSystemPromptOpts } from "./system-prompt";
import { getPersona } from "./personas";
import type {
  WhisperContext,
  WorkoutPlanSummary,
  WorkoutPR,
} from "./types";

const plan: WorkoutPlanSummary = {
  summary: "Peito + tríceps",
  totalExercises: 6,
  estimatedMin: 42,
  focusMuscles: ["peito", "tríceps"],
};

const prs: WorkoutPR[] = [
  { exerciseName: "supino reto", weightKg: 90, reps: 5, dateIso: "2026-05-22T10:00:00Z" },
];

function makeOpts(context: WhisperContext): BuildSystemPromptOpts {
  return {
    persona: getPersona("carolina"),
    patientName: "Camila",
    workoutPlan: plan,
    recentPRs: prs,
    context,
  };
}

describe("buildSystemPrompt", () => {
  it("inclui nome do paciente", () => {
    const out = buildSystemPrompt(
      makeOpts({ type: "workout_start", plan })
    );
    expect(out).toContain("Camila");
  });

  it("inclui regras duras", () => {
    const out = buildSystemPrompt(
      makeOpts({ type: "workout_start", plan })
    );
    expect(out).toContain("REGRAS DURAS");
    expect(out).toContain("Máximo 25 palavras");
    expect(out).toContain("Sem emoji");
  });

  it("inclui prompt_addition da persona escolhida", () => {
    const out = buildSystemPrompt(
      makeOpts({ type: "workout_start", plan })
    );
    expect(out).toContain("motivadora"); // Carolina prompt_addition
  });

  it("workout_start formata payload do plano", () => {
    const out = buildSystemPrompt(
      makeOpts({ type: "workout_start", plan })
    );
    expect(out).toContain("Peito + tríceps");
    expect(out).toContain("6");
    expect(out).toContain("42");
  });

  it("pre_set inclui exercício, série e peso", () => {
    const ctx: WhisperContext = {
      type: "pre_set",
      exerciseName: "supino reto",
      setNumber: 2,
      totalSets: 4,
      weightKg: 85,
      repsHint: "8-10",
      bestWeightKg: 90,
      isFirstSet: false,
    };
    const out = buildSystemPrompt(makeOpts(ctx));
    expect(out).toContain("supino reto");
    expect(out).toContain("2/4");
    expect(out).toContain("85");
    expect(out).toContain("8-10");
  });

  it("rest_countdown gera tarefa específica por threshold", () => {
    const out30 = buildSystemPrompt(makeOpts({ type: "rest_countdown", secondsLeft: 30 }));
    expect(out30).toContain("30 segundos");

    const out10 = buildSystemPrompt(makeOpts({ type: "rest_countdown", secondsLeft: 10 }));
    expect(out10).toContain("10 segundos");

    const out0 = buildSystemPrompt(makeOpts({ type: "rest_countdown", secondsLeft: 0 }));
    expect(out0).toContain("'vai!'");
  });

  it("set_complete com PR pede celebração específica", () => {
    const out = buildSystemPrompt(
      makeOpts({
        type: "set_complete",
        exerciseName: "agachamento",
        weightKg: 100,
        reps: 5,
        isPr: true,
        prGainKg: 5,
      })
    );
    expect(out).toContain("celebre");
    expect(out).toContain("PR");
  });

  it("set_complete sem PR pede frase curta", () => {
    const out = buildSystemPrompt(
      makeOpts({
        type: "set_complete",
        exerciseName: "agachamento",
        weightKg: 80,
        reps: 10,
        isPr: false,
        prGainKg: null,
      })
    );
    expect(out).toContain("MUITO curto");
  });

  it("workout_end inclui métricas resumidas", () => {
    const out = buildSystemPrompt(
      makeOpts({
        type: "workout_end",
        totalSeconds: 2700, // 45min
        setsCompleted: 20,
        setsPlanned: 24,
        prsCount: 2,
      })
    );
    expect(out).toContain("45min");
    expect(out).toContain("20/24");
    expect(out).toContain("2");
  });

  it("PRs vazios não quebram o build", () => {
    const opts = makeOpts({ type: "workout_start", plan });
    opts.recentPRs = [];
    const out = buildSystemPrompt(opts);
    expect(out).toContain("nenhum recente");
  });
});
