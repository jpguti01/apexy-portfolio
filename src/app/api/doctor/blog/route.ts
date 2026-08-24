import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/doctor/blog";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  title: z.string().min(3).max(200),
  excerpt: z.string().max(280).optional().nullable(),
  body_md: z.string().min(1).max(50000),
  cover_url: z.string().url().optional().nullable(),
  tags: z.array(z.string().max(40)).max(10).optional(),
  status: z.enum(["draft", "published"]).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireRoleApi(["doctor"]);
  if (!auth.ok) return NextResponse.json({ error: "Unauthorized" }, { status: auth.status });

  let parsed;
  try { parsed = bodySchema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors").select("id").eq("profile_id", auth.ctx.profile.id).maybeSingle();
  if (!doctor) return NextResponse.json({ error: "Doctor not found" }, { status: 403 });

  const { title, excerpt, body_md, cover_url, tags, status } = parsed.data;
  const baseSlug = slugify(title);
  if (!baseSlug) return NextResponse.json({ error: "Título inválido" }, { status: 400 });

  const admin = createAdminClient();

  let finalSlug = baseSlug;
  let suffix = 0;
  for (;;) {
    const { data: existing } = await admin
      .from("doctor_blog_posts")
      .select("id")
      .eq("doctor_id", doctor.id)
      .eq("slug", finalSlug)
      .maybeSingle();
    if (!existing) break;
    suffix += 1;
    finalSlug = `${baseSlug}-${suffix}`;
    if (suffix > 50) {
      return NextResponse.json({ error: "Não foi possível gerar slug único" }, { status: 500 });
    }
  }

  const willPublish = status === "published";
  const { data: inserted, error } = await admin
    .from("doctor_blog_posts")
    .insert({
      doctor_id: doctor.id,
      slug: finalSlug,
      title,
      excerpt: excerpt ?? null,
      body_md,
      cover_url: cover_url ?? null,
      tags: tags ?? [],
      status: willPublish ? "published" : "draft",
      published_at: willPublish ? new Date().toISOString() : null,
    })
    .select("id, slug")
    .single();

  if (error) {
    console.error("[blog.create]", error);
    return NextResponse.json({ error: "Falha ao salvar" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: inserted.id, slug: inserted.slug });
}
