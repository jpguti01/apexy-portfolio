import { describe, it, expect } from "vitest";
import { similarityScore } from "./substitute-similarity";

type E = {
  id: string;
  movement_pattern: string | null;
  primary_muscles: string[] | null;
  mechanic: string | null;
};

describe("similarityScore", () => {
  it("returns high score for identical movement_pattern + primary_muscles", () => {
    const a: E = { id: "a", movement_pattern: "push", primary_muscles: ["peito"], mechanic: "composto" };
    const b: E = { id: "b", movement_pattern: "push", primary_muscles: ["peito"], mechanic: "composto" };
    const s = similarityScore(a, b);
    expect(s).toBeGreaterThanOrEqual(2.5);
  });

  it("returns 0 for completely different exercises", () => {
    const a: E = { id: "a", movement_pattern: "push", primary_muscles: ["peito"], mechanic: "composto" };
    const b: E = { id: "b", movement_pattern: "pull", primary_muscles: ["costas"], mechanic: "isolado" };
    const s = similarityScore(a, b);
    expect(s).toBe(0);
  });

  it("returns medium score for same pattern but different muscles", () => {
    const a: E = { id: "a", movement_pattern: "push", primary_muscles: ["peito"], mechanic: "composto" };
    const b: E = { id: "b", movement_pattern: "push", primary_muscles: ["ombro"], mechanic: "composto" };
    const s = similarityScore(a, b);
    expect(s).toBeGreaterThan(0);
    expect(s).toBeLessThan(2.5);
  });

  it("weights primary_muscles overlap proportionally", () => {
    const a: E = { id: "a", movement_pattern: "push", primary_muscles: ["peito", "tríceps"], mechanic: "composto" };
    const b: E = { id: "b", movement_pattern: "push", primary_muscles: ["peito"], mechanic: "composto" };
    const c: E = { id: "c", movement_pattern: "push", primary_muscles: ["peito", "tríceps"], mechanic: "composto" };
    expect(similarityScore(a, b)).toBeLessThan(similarityScore(a, c));
  });

  it("treats null values as no match", () => {
    const a: E = { id: "a", movement_pattern: "push", primary_muscles: ["peito"], mechanic: "composto" };
    const b: E = { id: "b", movement_pattern: null, primary_muscles: null, mechanic: null };
    expect(similarityScore(a, b)).toBe(0);
  });

  it("never matches an exercise to itself (caller responsibility, but score is non-zero)", () => {
    const a: E = { id: "a", movement_pattern: "push", primary_muscles: ["peito"], mechanic: "composto" };
    expect(similarityScore(a, a)).toBeGreaterThan(0);
  });
});
