import { describe, it, expect } from "vitest";
import {
  WORKOUT_TITLE_TEMPLATES, MUSCLE_GROUPS, EQUIPMENT_OPTIONS,
} from "@/components/doctor/prescription-builder/workout/catalogs";

describe("workout catalogs", () => {
  it("title templates não tem duplicatas", () => {
    expect(new Set(WORKOUT_TITLE_TEMPLATES).size).toBe(WORKOUT_TITLE_TEMPLATES.length);
  });
  it("inclui Hipertrofia A/B/C e Mobilidade", () => {
    expect(WORKOUT_TITLE_TEMPLATES).toContain("Hipertrofia A/B/C");
    expect(WORKOUT_TITLE_TEMPLATES).toContain("Mobilidade");
  });
  it("MUSCLE_GROUPS tem grupos principais", () => {
    expect(MUSCLE_GROUPS).toContain("peito");
    expect(MUSCLE_GROUPS).toContain("costas");
    expect(MUSCLE_GROUPS).toContain("quadriceps");
  });
  it("EQUIPMENT_OPTIONS sem duplicatas", () => {
    expect(new Set(EQUIPMENT_OPTIONS).size).toBe(EQUIPMENT_OPTIONS.length);
  });
});
