import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { TablesUpdate } from "@/types/database";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  before_url: z.string().url().optional().nullable(),
  after_url: z.string().url().optional(),
  duration_label: z.string().max(40).optional().nullable(),
  consent_obtained: z.boolean().optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  display_order: z.number().int().min(0).max(999).optional(),
});

async function loadOwn(profileId: string, id: string) {
  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors").select("id").eq("profile_id", profileId).maybeSingle();
  if (!doctor) return null;
  const admin = createAdminClient();
  const { data: row } = await admin
    .from("doctor_portfolio")
    .select("id, doctor_id, consent_obtained")
    .eq("id", id)
    .eq("doctor_id", doctor.id)
    .maybeSingle();
  return row ? { admin, row } : null;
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

  const ctx = await loadOwn(auth.ctx.profile.id, id);
  if (!ctx) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const willPublish = parsed.data.status === "published";
  const consentNow = parsed.data.consent_obtained ?? ctx.row.consent_obtained;
  if (willPublish && !consentNow) {
    return NextResponse.json(
      { error: "Para publicar, marque que o consentimento do paciente foi obtido." },
      { status: 400 },
    );
  }

  const update: TablesUpdate<"doctor_portfolio"> = { ...parsed.data };
  if (parsed.data.consent_obtained === true && !ctx.row.consent_obtained) {
    update.consent_acknowledged_at = new Date().toISOString();
  }

  const { error } = await ctx.admin.from("doctor_portfolio").update(update).eq("id", id);
  if (error) {
    console.error("[portfolio.patch]", error);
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

  const ctx = await loadOwn(auth.ctx.profile.id, id);
  if (!ctx) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { error } = await ctx.admin.from("doctor_portfolio").delete().eq("id", id);
  if (error) {
    console.error("[portfolio.delete]", error);
    return NextResponse.json({ error: "Falha ao deletar" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
