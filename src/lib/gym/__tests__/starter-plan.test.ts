import { describe, it, expect } from "vitest";
import { buildStarterWorkoutPlan, buildStarterNutritionPlan } from "../starter-plan";

describe("buildStarterWorkoutPlan", () => {
  it("creates 3 workout days A/B/C for given patient", () => {
    const plan = buildStarterWorkoutPlan("patient-1", "creator-1");
    expect(plan.patient_id).toBe("patient-1");
    expect(plan.created_by).toBe("creator-1");
    expect(plan.title).toContain("Iniciante");
    expect(plan.days).toHaveLength(3);
    expect(plan.days.map((d) => d.label).sort()).toEqual(["A", "B", "C"]);
  });
});

describe("buildStarterNutritionPlan", () => {
  it("creates a basic nutrition plan with 5 meals", () => {
    const plan = buildStarterNutritionPlan("patient-1", "creator-1");
    expect(plan.meals).toHaveLength(5);
    expect(plan.meals.map((m) => m.meal_type)).toEqual([
      "breakfast",
      "morning_snack",
      "lunch",
      "afternoon_snack",
      "dinner",
    ]);
  });
});
