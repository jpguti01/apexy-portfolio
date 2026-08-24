import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const specialty = request.nextUrl.searchParams.get("specialty");
  const supabase = createAdminClient();

  let q = supabase
    .from("doctors")
    .select(`
      id, specialty, monthly_price_cents, pricing_published_at,
      profile:profiles!doctors_profile_id_fkey(name, avatar_url)
    `)
    .not("pricing_published_at", "is", null)
    .order("monthly_price_cents", { ascending: true });

  if (specialty) q = q.eq("specialty", specialty);

  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    specialists: (data ?? []).map((d) => {
      const profile = Array.isArray(d.profile) ? d.profile[0] : d.profile;
      return {
        id: d.id,
        name: profile?.name ?? "Especialista",
        avatar_url: profile?.avatar_url ?? null,
        specialty: d.specialty,
        short_bio: null,
        monthly_price_cents: d.monthly_price_cents,
      };
    }),
  });
}
