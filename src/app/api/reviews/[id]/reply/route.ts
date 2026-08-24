import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

const bodySchema = z.object({
  text: z.string().trim().min(1).max(1000),
});

async function authDoctorOwner(reviewId: string, userId: string) {
  const admin = createAdminClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sbAny = admin as any;
  const { data } = await sbAny
    .from("doctor_reviews")
    .select(`id, doctor:doctors!inner ( profile:profiles!doctors_profile_id_fkey ( user_id ) )`)
    .eq("id", reviewId)
    .maybeSingle();
  if (!data) return false;
  const docWrap = Array.isArray(data.doctor) ? data.doctor[0] : data.doctor;
  const docProfile = docWrap?.profile && (Array.isArray(docWrap.profile) ? docWrap.profile[0] : docWrap.profile);
  return docProfile?.user_id === userId;
}

export async function POST(request: NextRequest, { params }: { params: Params }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!await authDoctorOwner(id, user.id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let parsed;
  try { parsed = bodySchema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const { error } = await supabase
    .from("doctor_reviews")
    .update({ reply_text: parsed.data.text })
    .eq("id", id)
    .is("reply_text", null);

  if (error) {
    console.error("[reviews.reply.post]", error);
    return NextResponse.json({ error: "Falha ao responder" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: NextRequest, { params }: { params: Params }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!await authDoctorOwner(id, user.id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let parsed;
  try { parsed = bodySchema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const { data, error } = await supabase
    .from("doctor_reviews")
    .update({ reply_text: parsed.data.text })
    .eq("id", id)
    .not("reply_text", "is", null)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("[reviews.reply.patch]", error);
    return NextResponse.json({ error: "Falha ao editar" }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Reply nao encontrada ou fora da janela de 7d" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: NextRequest, { params }: { params: Params }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!await authDoctorOwner(id, user.id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { error } = await supabase
    .from("doctor_reviews")
    .update({ reply_text: null })
    .eq("id", id);
  if (error) {
    console.error("[reviews.reply.delete]", error);
    return NextResponse.json({ error: "Falha ao remover" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
