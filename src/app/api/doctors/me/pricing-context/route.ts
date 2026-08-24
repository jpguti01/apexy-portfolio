import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPricingRule } from "@/lib/marketplace/pricing-rules";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", user.id).maybeSingle();
  if (!profile) return NextResponse.json({ error: "profile_not_found" }, { status: 404 });

  const { data: doctor } = await supabase
    .from("doctors")
    .select("specialty, monthly_price_cents, pricing_published_at")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!doctor) return NextResponse.json({ error: "doctor_not_found" }, { status: 404 });

  const rule = doctor.specialty ? await getPricingRule(supabase, doctor.specialty) : null;
  return NextResponse.json({
    rule,
    current_price_cents: doctor.monthly_price_cents,
    published_at: doctor.pricing_published_at,
  });
}
