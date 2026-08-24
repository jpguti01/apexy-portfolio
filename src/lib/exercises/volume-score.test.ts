import { describe, it, expect } from "vitest";
import { computeMuscleVolumeScores } from "./volume-score";

type Ex = { library_id: string | null; sets: number };
type Lib = { id: string; primary_muscles: string[] | null; secondary_muscles: string[] | null };

describe("computeMuscleVolumeScores", () => {
  it("returns empty when no exercises", () => {
    expect(computeMuscleVolumeScores([], [])).toEqual({});
  });

  it("sums sets across primary muscles (weight 1.0)", () => {
    const lib: Lib[] = [{ id: "l1", primary_muscles: ["peito"], secondary_muscles: [] }];
    const ex: Ex[] = [{ library_id: "l1", sets: 4 }];
    const r = computeMuscleVolumeScores(ex, lib);
    expect(r["peito"]).toEqual({ sets: 4, score: 4 });
  });

  it("sums sets across secondary muscles (weight 0.5)", () => {
    const lib: Lib[] = [{ id: "l1", primary_muscles: [], secondary_muscles: ["tríceps"] }];
    const ex: Ex[] = [{ library_id: "l1", sets: 4 }];
    const r = computeMuscleVolumeScores(ex, lib);
    expect(r["tríceps"]).toEqual({ sets: 4, score: 2 });
  });

  it("combines primary + secondary for shared muscle", () => {
    const lib: Lib[] = [
      { id: "l1", primary_muscles: ["peito"], secondary_muscles: [] },
      { id: "l2", primary_muscles: ["ombro"], secondary_muscles: ["peito"] },
    ];
    const ex: Ex[] = [
      { library_id: "l1", sets: 4 },
      { library_id: "l2", sets: 2 },
    ];
    const r = computeMuscleVolumeScores(ex, lib);
    expect(r["peito"]).toEqual({ sets: 6, score: 5 }); // 4×1 + 2×0.5
    expect(r["ombro"]).toEqual({ sets: 2, score: 2 });
  });

  it("ignores exercises without library_id", () => {
    const lib: Lib[] = [];
    const ex: Ex[] = [{ library_id: null, sets: 3 }];
    const r = computeMuscleVolumeScores(ex, lib);
    expect(r).toEqual({});
  });

  it("ignores library_id not in library map", () => {
    const lib: Lib[] = [{ id: "l1", primary_muscles: ["peito"], secondary_muscles: [] }];
    const ex: Ex[] = [{ library_id: "MISSING", sets: 3 }];
    const r = computeMuscleVolumeScores(ex, lib);
    expect(r).toEqual({});
  });

  it("treats 0 or NaN sets as 0", () => {
    const lib: Lib[] = [{ id: "l1", primary_muscles: ["peito"], secondary_muscles: [] }];
    const ex: Ex[] = [{ library_id: "l1", sets: 0 }, { library_id: "l1", sets: NaN }];
    const r = computeMuscleVolumeScores(ex, lib);
    expect(r["peito"]).toEqual({ sets: 0, score: 0 });
  });
});
