import type { CheckinState, CheckinMood } from "./types";

export type RawCheckin = {
  mood: CheckinMood | string | null;
  weight_kg: number | null;
};

const ALLOWED_MOODS: CheckinMood[] = ["good", "neutral", "bad"];

export function computeCheckinState(row: RawCheckin | null): CheckinState {
  if (!row) return { kind: "not-done" };
  const mood = ALLOWED_MOODS.includes(row.mood as CheckinMood) ? (row.mood as CheckinMood) : null;
  return {
    kind: "done",
    mood,
    weightKg: typeof row.weight_kg === "number" ? row.weight_kg : null,
  };
}
