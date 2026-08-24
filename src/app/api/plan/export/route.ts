import { createClient } from "@/lib/supabase/server";
import { generatePlanHTML } from "@/lib/plan/generate-plan-html";
import type { AlertEntry, MealEntry } from "@/lib/plan/generate-plan-html";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("user_id", user.id)
    .single();

  if (!profile) {
    return new Response(JSON.stringify({ error: "Profile not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { data: patient } = await supabase
    .from("patients")
    .select("id, birth_date, goal, height_cm")
    .eq("profile_id", profile.id)
    .single();

  if (!patient) {
    return new Response(JSON.stringify({ error: "Patient not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const today = new Date().toISOString().split("T")[0];

  const [planResult, lastCheckinResult] = await Promise.all([
    supabase
      .from("nutrition_plans")
      .select(`
        id, title, valid_from,
        alerts_json,
        nutrition_plan_meals (
          meal_type, time, foods_json, sort_order, observations
        )
      `)
      .eq("patient_id", patient.id)
      .lte("valid_from", today)
      .or(`valid_until.is.null,valid_until.gte.${today}`)
      .order("valid_from", { ascending: false })
      .limit(1)
      .maybeSingle(),

    supabase
      .from("daily_checkins")
      .select("weight_kg")
      .eq("patient_id", patient.id)
      .not("weight_kg", "is", null)
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!planResult.data) {
    return new Response(JSON.stringify({ error: "No active plan" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const plan = planResult.data;
  const meals = ([...(plan.nutrition_plan_meals ?? [])] as MealEntry[]).sort(
    (a, b) => ((a as { sort_order?: number }).sort_order ?? 0) - ((b as { sort_order?: number }).sort_order ?? 0)
  );

  const html = generatePlanHTML({
    patientName: profile.name,
    patientGoal: patient.goal ?? null,
    heightCm: patient.height_cm ?? null,
    currentWeightKg: (lastCheckinResult.data?.weight_kg as number | null) ?? null,
    birthDate: patient.birth_date ?? null,
    planTitle: plan.title,
    planValidFrom: plan.valid_from,
    meals,
    alerts: (plan.alerts_json as AlertEntry[] | null) ?? [],
  });

  const firstName = profile.name.split(" ")[0].toLowerCase();

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="plano-${firstName}.html"`,
      "Cache-Control": "no-store",
    },
  });
}
