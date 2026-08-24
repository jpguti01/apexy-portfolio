import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

// POST /api/doctors/[id]/view
// Tracking de visualização. Throttle 1/h por (viewer_user_id, doctor_id).
// Anônimos podem inserir sem throttle (best effort).

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

const THROTTLE_MS = 60 * 60 * 1000;

export async function POST(_request: NextRequest, { params }: { params: Params }) {
  const { id: doctorId } = await params;
  if (!doctorId) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = createAdminClient();

  if (user) {
    const cutoff = new Date(Date.now() - THROTTLE_MS).toISOString();
    const { data: recent } = await admin
      .from("doctor_profile_views")
      .select("id")
      .eq("doctor_id", doctorId)
      .eq("viewer_user_id", user.id)
      .gte("viewed_at", cutoff)
      .limit(1)
      .maybeSingle();
    if (recent) {
      return NextResponse.json({ ok: true, throttled: true });
    }
  }

  await admin.from("doctor_profile_views").insert({
    doctor_id: doctorId,
    viewer_user_id: user?.id ?? null,
  });

  return NextResponse.json({ ok: true });
}
