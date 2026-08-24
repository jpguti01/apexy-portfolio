import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { similarityScore } from "@/lib/exercises/substitute-similarity";

interface RequestBody {
  exercise_id?: string;
  exclude_equipment?: string[];
}

export async function POST(req: Request) {
  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.exercise_id || typeof body.exercise_id !== "string") {
    return NextResponse.json({ error: "exercise_id required" }, { status: 400 });
  }

  const excludeEquipment = Array.isArray(body.exclude_equipment) ? body.exclude_equipment : [];

  const supabase = await createClient();

  const { data: target, error: targetErr } = await supabase
    .from("exercise_library")
    .select("id, movement_pattern, primary_muscles, mechanic")
    .eq("id", body.exercise_id)
    .maybeSingle();

  if (targetErr || !target) {
    return NextResponse.json({ error: "exercise not found" }, { status: 404 });
  }

  if (!target.movement_pattern) {
    return NextResponse.json({ substitutes: [] });
  }

  // Fetch candidates with same movement_pattern (cheapest filter at DB level).
  const { data: candidates, error: candErr } = await supabase
    .from("exercise_library")
    .select("id, name, muscle_group, equipment, movement_pattern, mechanic, primary_muscles, secondary_muscles, required_tier, default_sets, default_reps, default_rest_seconds, preview_url, thumbnail_url, image_start_url, image_end_url, media_source, media_review_status")
    .eq("movement_pattern", target.movement_pattern)
    .eq("is_public", true)
    .neq("id", target.id);

  if (candErr) {
    return NextResponse.json({ error: candErr.message }, { status: 500 });
  }

  const filtered = (candidates ?? []).filter(
    (c) => !excludeEquipment.length || !excludeEquipment.includes(c.equipment ?? "")
  );

  const scored = filtered
    .map((c) => ({ ...c, _score: similarityScore(target, c) }))
    .filter((c) => c._score > 0)
    .sort((a, b) => b._score - a._score)
    .slice(0, 10)
    .map(({ _score: _, ...c }) => c);

  return NextResponse.json({ substitutes: scored });
}
