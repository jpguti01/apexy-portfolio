import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: NextRequest) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Não autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Arquivo ausente" }, { status: 400 });
  }
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json({ error: "Tipo não permitido (use jpeg/png/webp)" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Arquivo maior que 5MB" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors").select("id").eq("profile_id", auth.ctx.profile.id).maybeSingle();
  if (!doctor) {
    return NextResponse.json({ error: "Doctor não encontrado" }, { status: 412 });
  }

  const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
  const path = `${doctor.id}/cover-${Date.now()}.${ext}`;

  const { error: upErr } = await supabase.storage
    .from("doctor-photos")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (upErr) {
    return NextResponse.json({ error: `upload: ${upErr.message}` }, { status: 500 });
  }

  const { data: pub } = supabase.storage.from("doctor-photos").getPublicUrl(path);
  const url = pub.publicUrl;

  const { error: setErr } = await supabase
    .from("doctor_settings")
    .upsert({ doctor_id: doctor.id, cover_image_url: url, updated_at: new Date().toISOString() },
            { onConflict: "doctor_id" });
  if (setErr) {
    return NextResponse.json({ error: `settings: ${setErr.message}` }, { status: 500 });
  }

  return NextResponse.json({ ok: true, url });
}
