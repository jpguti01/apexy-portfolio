import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";

const Body = z.object({ listed: z.boolean() });

export async function POST(req: Request) {
  const { profile } = await requirePortal("doctor");

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (!doctor) {
    return NextResponse.json({ error: "no_doctor_row" }, { status: 412 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("doctors")
    .update({ is_listed_in_marketplace: body.listed })
    .eq("id", doctor.id);

  if (error) {
    return NextResponse.json({ error: "update_failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, listed: body.listed });
}
