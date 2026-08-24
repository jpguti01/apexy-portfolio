import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(request: NextRequest) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Não autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  const body = await request.json().catch(() => null);
  const y = Number((body as { y?: unknown } | null)?.y);
  if (!Number.isFinite(y) || y < 0 || y > 100) {
    return NextResponse.json({ error: "y deve ser número entre 0 e 100" }, { status: 400 });
  }
  const rounded = Math.round(y);

  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", auth.ctx.profile.id)
    .maybeSingle();
  if (!doctor) {
    return NextResponse.json({ error: "Doctor não encontrado" }, { status: 412 });
  }

  const { error: setErr } = await supabase
    .from("doctor_settings")
    .upsert(
      { doctor_id: doctor.id, cover_position_y: rounded, updated_at: new Date().toISOString() },
      { onConflict: "doctor_id" },
    );
  if (setErr) {
    return NextResponse.json({ error: `settings: ${setErr.message}` }, { status: 500 });
  }

  return NextResponse.json({ ok: true, y: rounded });
}
