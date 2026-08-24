import { describe, it, expect } from "vitest";
import {
  NUTRITION_TITLE_TEMPLATES, MEAL_TYPES, UNITS,
} from "@/components/doctor/prescription-builder/nutrition/catalogs";

describe("nutrition catalogs", () => {
  it("title templates não tem duplicatas", () => {
    expect(new Set(NUTRITION_TITLE_TEMPLATES).size).toBe(NUTRITION_TITLE_TEMPLATES.length);
  });
  it("title templates inclui Low Carb e Bulking", () => {
    expect(NUTRITION_TITLE_TEMPLATES).toContain("Low Carb");
    expect(NUTRITION_TITLE_TEMPLATES).toContain("Bulking");
  });
  it("MEAL_TYPES tem ao menos café/almoço/jantar", () => {
    expect(MEAL_TYPES).toContain("Café da manhã");
    expect(MEAL_TYPES).toContain("Almoço");
    expect(MEAL_TYPES).toContain("Jantar");
  });
  it("UNITS sem duplicatas", () => {
    expect(new Set(UNITS).size).toBe(UNITS.length);
  });
});
