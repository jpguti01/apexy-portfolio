import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";
import type { TablesUpdate } from "@/types/database";

const PatchSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    body: z.string().trim().min(1).max(2000).optional(),
    badge: z.string().trim().max(24).nullable().optional(),
    cta_label: z.string().trim().max(40).nullable().optional(),
    cta_href: z.string().trim().max(200).nullable().optional(),
    audience: z.enum(["patient", "doctor", "all"]).optional(),
    active: z.boolean().optional(),
    republish: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "empty_patch");

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleApi(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: "forbidden" }, { status: auth.status });
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { republish, ...rest } = parsed.data;
  const update: TablesUpdate<"app_updates"> = { ...rest, updated_at: new Date().toISOString() };
  if (republish) update.published_at = new Date().toISOString();

  const supabase = await createClient();
  const { error } = await supabase.from("app_updates").update(update).eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleApi(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: "forbidden" }, { status: auth.status });
  }

  const { id } = await params;
  const supabase = await createClient();
  const { error } = await supabase.from("app_updates").delete().eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
