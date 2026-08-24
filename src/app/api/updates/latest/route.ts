import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, last_seen_update_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile) return NextResponse.json({ update: null });

  const audienceFilter =
    profile.role === "patient"
      ? "patient,all"
      : profile.role === "doctor"
        ? "doctor,all"
        : "patient,doctor,all";

  let query = supabase
    .from("app_updates")
    .select(
      "id, title, body, badge, cta_label, cta_href, audience, published_at"
    )
    .eq("active", true)
    .in("audience", audienceFilter.split(","))
    .order("published_at", { ascending: false })
    .limit(1);

  if (profile.last_seen_update_at) {
    query = query.gt("published_at", profile.last_seen_update_at);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ update: data?.[0] ?? null });
}
