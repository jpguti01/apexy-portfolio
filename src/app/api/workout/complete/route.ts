import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { appDay } from "@/lib/date/app-day";
import type { Json } from "@/types/database";

interface IncomingSetLog {
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  loggedAt: string;
}

interface RequestBody {
  plan_id?: string;
  started_at?: string;
  duration_min?: number;
  logs?: Record<string, IncomingSetLog[]>;
}

function isValidUuid(v: unknown): v is string {
  return typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}

export async function POST(req: Request) {
  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isValidUuid(body.plan_id)) {
    return NextResponse.json({ error: "plan_id required (uuid)" }, { status: 400 });
  }
  if (typeof body.started_at !== "string" || Number.isNaN(Date.parse(body.started_at))) {
    return NextResponse.json({ error: "started_at required (ISO)" }, { status: 400 });
  }
  if (typeof body.duration_min !== "number" || body.duration_min < 0) {
    return NextResponse.json({ error: "duration_min required (>= 0)" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Resolve patient_id pelo profile do user
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 401 });

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!patient) return NextResponse.json({ error: "Patient not found" }, { status: 401 });

  const startedAt = new Date(body.started_at);
  const completionDate = appDay(startedAt);

  // Idempotency: se já existe completion deste paciente pro plan_id com started_at em janela de 2h, retorna o existente.
  const twoHoursAgo = new Date(Date.parse(body.started_at) - 2 * 60 * 60 * 1000).toISOString();
  const twoHoursAhead = new Date(Date.parse(body.started_at) + 2 * 60 * 60 * 1000).toISOString();
  const { data: existing } = await supabase
    .from("workout_completions")
    .select("id")
    .eq("patient_id", patient.id)
    .eq("plan_id", body.plan_id)
    .gte("started_at", twoHoursAgo)
    .lte("started_at", twoHoursAhead)
    .maybeSingle();

  if (existing) {
    await supabase.from("daily_checkins").upsert(
      {
        patient_id: patient.id,
        date: completionDate,
        trained: true,
        source: "app",
      },
      { onConflict: "patient_id,date" }
    );
    return NextResponse.json({ success: true, completion_id: existing.id, idempotent: true });
  }

  const logsJson = body.logs ?? {};

  const { data: inserted, error: insertErr } = await supabase
    .from("workout_completions")
    .insert({
      patient_id: patient.id,
      plan_id: body.plan_id,
      title: "Treino",
      date: completionDate,
      duration_min: Math.round(body.duration_min),
      started_at: body.started_at,
      completed_at: new Date().toISOString(),
      logs_json: logsJson as unknown as Json,
    })
    .select("id")
    .single();

  if (insertErr || !inserted) {
    return NextResponse.json({ error: insertErr?.message ?? "Insert failed" }, { status: 500 });
  }

  const { error: checkinErr } = await supabase.from("daily_checkins").upsert(
    {
      patient_id: patient.id,
      date: completionDate,
      trained: true,
      source: "app",
    },
    { onConflict: "patient_id,date" }
  );

  if (checkinErr) {
    return NextResponse.json({ error: checkinErr.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, completion_id: inserted.id });
}
