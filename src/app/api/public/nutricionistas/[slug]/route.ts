import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getListedDoctorBySlug, listPublicSlots } from "@/lib/marketplace/queries";

export const dynamic = "force-dynamic";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!slug || slug.length > 80) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const supabase = await createClient();
  try {
    const doctor = await getListedDoctorBySlug(supabase, slug);
    if (!doctor) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const slots = await listPublicSlots(supabase, doctor.id);
    return NextResponse.json({ doctor, slots });
  } catch (err) {
    console.error("[public/nutricionistas/[slug]] error", err);
    return NextResponse.json({ error: "Failed to load doctor" }, { status: 500 });
  }
}
