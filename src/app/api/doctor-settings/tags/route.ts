import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  tag_slugs: z.array(z.string().regex(/^[a-z0-9-]+$/)).max(5),
});

export async function PUT(request: NextRequest) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Não autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  let parsed;
  try {
    parsed = bodySchema.safeParse(await request.json());
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }
  if (!parsed.success) {
    return NextResponse.json({ error: "Body inválido (max 5 slugs, [a-z0-9-])" }, { status: 400 });
  }
  const { tag_slugs } = parsed.data;

  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from("doctors").select("id, specialty").eq("profile_id", auth.ctx.profile.id).maybeSingle();
  if (!doctor) {
    return NextResponse.json({ error: "Doctor não encontrado" }, { status: 412 });
  }
  if (!doctor.specialty) {
    return NextResponse.json({ error: "Defina sua especialidade antes de adicionar tags." }, { status: 400 });
  }

  let tagIds: string[] = [];
  if (tag_slugs.length > 0) {
    const { data: tags, error: tagsErr } = await supabase
      .from("specialty_tags")
      .select("id, slug")
      .eq("specialty", doctor.specialty)
      .in("slug", tag_slugs);
    if (tagsErr) {
      return NextResponse.json({ error: `tags lookup: ${tagsErr.message}` }, { status: 500 });
    }
    if ((tags ?? []).length !== tag_slugs.length) {
      return NextResponse.json({ error: "Uma ou mais tags inválidas pra sua especialidade" }, { status: 400 });
    }
    tagIds = (tags ?? []).map((t) => t.id);
  }

  const { error: delErr } = await supabase
    .from("doctor_tags").delete().eq("doctor_id", doctor.id);
  if (delErr) {
    return NextResponse.json({ error: `delete: ${delErr.message}` }, { status: 500 });
  }

  if (tagIds.length > 0) {
    const rows = tagIds.map((tag_id) => ({ doctor_id: doctor.id, tag_id }));
    const { error: insErr } = await supabase.from("doctor_tags").insert(rows);
    if (insErr) {
      return NextResponse.json({ error: `insert: ${insErr.message}` }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true, tag_ids: tagIds });
}
