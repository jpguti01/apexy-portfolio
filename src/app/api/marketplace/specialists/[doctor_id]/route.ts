import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ doctor_id: string }> },
) {
  const { doctor_id } = await params;
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("doctors")
    .select(`
      id, specialty, monthly_price_cents,
      profile:profiles!doctors_profile_id_fkey(name, avatar_url)
    `)
    .eq("id", doctor_id)
    .not("pricing_published_at", "is", null)
    .maybeSingle();

  if (error || !data) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const profile = Array.isArray(data.profile) ? data.profile[0] : data.profile;

  return NextResponse.json({
    specialist: {
      id: data.id,
      name: profile?.name ?? "Especialista",
      avatar_url: profile?.avatar_url ?? null,
      specialty: data.specialty,
      monthly_price_cents: data.monthly_price_cents,
    },
  });
}
