import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { TablesUpdate } from "@/types/database";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  excerpt: z.string().max(280).optional().nullable(),
  body_md: z.string().min(1).max(50000).optional(),
  cover_url: z.string().url().optional().nullable(),
  tags: z.array(z.string().max(40)).max(10).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

async function loadOwnPost(profileId: string, postId: string) {
  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors").select("id").eq("profile_id", profileId).maybeSingle();
  if (!doctor) return null;
  const admin = createAdminClient();
  const { data: post } = await admin
    .from("doctor_blog_posts")
    .select("id, doctor_id, status, published_at")
    .eq("id", postId)
    .eq("doctor_id", doctor.id)
    .maybeSingle();
  return post ? { admin, post } : null;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoleApi(["doctor"]);
  if (!auth.ok) return NextResponse.json({ error: "Unauthorized" }, { status: auth.status });
  const { id } = await params;

  let parsed;
  try { parsed = patchSchema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const ctx = await loadOwnPost(auth.ctx.profile.id, id);
  if (!ctx) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const update: TablesUpdate<"doctor_blog_posts"> = { ...parsed.data };
  if (parsed.data.status === "published" && ctx.post.status !== "published") {
    update.published_at = new Date().toISOString();
  }

  const { error } = await ctx.admin
    .from("doctor_blog_posts")
    .update(update)
    .eq("id", id);
  if (error) {
    console.error("[blog.patch]", error);
    return NextResponse.json({ error: "Falha ao atualizar" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoleApi(["doctor"]);
  if (!auth.ok) return NextResponse.json({ error: "Unauthorized" }, { status: auth.status });
  const { id } = await params;

  const ctx = await loadOwnPost(auth.ctx.profile.id, id);
  if (!ctx) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { error } = await ctx.admin.from("doctor_blog_posts").delete().eq("id", id);
  if (error) {
    console.error("[blog.delete]", error);
    return NextResponse.json({ error: "Falha ao deletar" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
