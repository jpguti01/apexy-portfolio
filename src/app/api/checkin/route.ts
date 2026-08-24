import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

// Authoritative server-side endpoint for daily check-ins coming from the patient app.
// Mirrors the WhatsApp webhook check-in flow so both sources go through the same
// validation and trigger the apex_proactive `bad_checkin_reaction` hook on bad mood.

const CheckinSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weight_kg: z.number().positive().max(500).nullable().optional(),
  sleep_hours: z.number().min(0).max(24).nullable().optional(),
  water_ml: z.number().int().min(0).max(10000).nullable().optional(),
  trained: z.boolean().nullable().optional(),
  mood: z.number().int().min(1).max(5).nullable().optional(),
});

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: z.infer<typeof CheckinSchema>;
  try {
    body = CheckinSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  // Resolve patient from authenticated user
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) {
    return NextResponse.json({ error: "no_profile" }, { status: 404 });
  }

  const { data: patient } = await supabase
    .from("patients")
    .select("id, subscription_tier")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!patient) {
    return NextResponse.json({ error: "no_patient" }, { status: 404 });
  }

  const { error: upsertError } = await supabase
    .from("daily_checkins")
    .upsert(
      {
        patient_id: patient.id,
        date: body.date,
        source: "app",
        ...(body.weight_kg != null ? { weight_kg: body.weight_kg } : {}),
        ...(body.sleep_hours != null ? { sleep_hours: body.sleep_hours } : {}),
        ...(body.water_ml != null ? { water_ml: body.water_ml } : {}),
        ...(body.trained != null ? { trained: body.trained } : {}),
        ...(body.mood != null ? { mood: body.mood } : {}),
      },
      { onConflict: "patient_id,date" }
    );

  if (upsertError) {
    console.error("[checkin] upsert error", upsertError);
    return NextResponse.json({ error: upsertError.message }, { status: 500 });
  }

  // Dismiss streak_breaking events: ao registrar check-in do dia, o banner
  // o alerta de streak em risco perde sentido. Marca como dismissed para
  // sumir da UI imediatamente sem esperar o próximo cron.
  try {
    await supabase
      .from("apex_proactive_events")
      .update({ dismissed_at: new Date().toISOString() })
      .eq("patient_id", patient.id)
      .eq("trigger_type", "streak_breaking")
      .is("dismissed_at", null);
  } catch (err) {
    console.error("[checkin] dismiss streak_breaking failed", err);
    // Não falha o check-in se dismiss falhar
  }

  // Fire apex_proactive bad_checkin_reaction hook on bad mood (<= 2).
  if (typeof body.mood === "number" && body.mood <= 2) {
    try {
      const { dispatchBadCheckinReaction } = await import("@/lib/apex-proactive/actions");
      const tier = ((patient as { subscription_tier?: string }).subscription_tier ?? "free") as
        | "free"
        | "pro"
        | "master";
      await dispatchBadCheckinReaction(supabase, {
        patientId: patient.id,
        profileName: profile.name ?? "voce",
        tier,
        mood: body.mood,
        sleepHours: body.sleep_hours ?? null,
        trained: body.trained ?? null,
      });
    } catch (err) {
      console.error("[apex-proativo] bad_checkin_reaction (app) falhou", err);
      // Do not fail the check-in on hook failure
    }
  }

  return NextResponse.json({ ok: true });
}
