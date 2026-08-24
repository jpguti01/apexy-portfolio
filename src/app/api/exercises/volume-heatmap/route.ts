import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { computeMuscleVolumeScores } from "@/lib/exercises/volume-score";

interface RequestBody {
  exercises?: Array<{ library_id: string | null; sets: number }>;
}

export async function POST(req: Request) {
  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const exercises = Array.isArray(body.exercises) ? body.exercises : [];
  const libraryIds = Array.from(
    new Set(exercises.map((e) => e.library_id).filter((id): id is string => typeof id === "string"))
  );

  if (libraryIds.length === 0) {
    return NextResponse.json({ muscles: {} });
  }

  const supabase = await createClient();

  const { data: library, error } = await supabase
    .from("exercise_library")
    .select("id, primary_muscles, secondary_muscles")
    .in("id", libraryIds);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const muscles = computeMuscleVolumeScores(exercises, library ?? []);
  return NextResponse.json({ muscles });
}
