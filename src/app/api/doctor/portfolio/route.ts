import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(2000).optional().nullable(),
  before_url: z.string().url().optional().nullable(),
  after_url: z.string().url(),
  duration_label: z.string().max(40).optional().nullable(),
  consent_obtained: z.boolean(),
  status: z.enum(["draft", "published"]).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireRoleApi(["doctor"]);
  if (!auth.ok) return NextResponse.json({ error: "Unauthorized" }, { status: auth.status });

  let parsed;
  try { parsed = bodySchema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const willPublish = parsed.data.status === "published";
  if (willPublish && !parsed.data.consent_obtained) {
    return NextResponse.json(
      { error: "Para publicar, marque que o consentimento do paciente foi obtido." },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors").select("id").eq("profile_id", auth.ctx.profile.id).maybeSingle();
  if (!doctor) return NextResponse.json({ error: "Doctor not found" }, { status: 403 });

  const admin = createAdminClient();
  const { data: inserted, error } = await admin
    .from("doctor_portfolio")
    .insert({
      doctor_id: doctor.id,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      before_url: parsed.data.before_url ?? null,
      after_url: parsed.data.after_url,
      duration_label: parsed.data.duration_label ?? null,
      consent_obtained: parsed.data.consent_obtained,
      consent_acknowledged_at: parsed.data.consent_obtained ? new Date().toISOString() : null,
      status: willPublish ? "published" : "draft",
    })
    .select("id")
    .single();

  if (error) {
    console.error("[portfolio.create]", error);
    return NextResponse.json({ error: "Falha ao salvar" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: inserted.id });
}
