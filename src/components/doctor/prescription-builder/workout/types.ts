// src/components/doctor/prescription-builder/workout/types.ts
export type Exercise = {
  _id: string;
  name: string;
  sets: string;
  reps: string;
  rest_seconds: string;
  weight_kg: string;
  notes: string;
  expanded: boolean;
  sourcedFromLibrary: boolean;
  library_id: string | null;
};

export const uid = () => Math.random().toString(36).slice(2, 9);

export function newExercise(initial: Partial<Exercise> = {}): Exercise {
  return {
    _id: uid(),
    name: "",
    sets: "3",
    reps: "10-12",
    rest_seconds: "60",
    weight_kg: "",
    notes: "",
    expanded: !initial.sourcedFromLibrary,
    sourcedFromLibrary: false,
    library_id: null,
    ...initial,
  };
}
