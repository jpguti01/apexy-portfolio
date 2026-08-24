import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

const bodySchema = z.object({
  action: z.enum(["dismiss", "hide"]),
});

export async function POST(request: NextRequest, { params }: { params: Params }) {
  const { id: reportId } = await params;
  const auth = await requireRoleApi(["admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Não autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  let parsed;
  try { parsed = bodySchema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "Invalid action" }, { status: 400 });

  const admin = createAdminClient();

  const { data: report } = await admin
    .from("doctor_review_reports")
    .select("id, review_id, status")
    .eq("id", reportId)
    .maybeSingle();
  if (!report) return NextResponse.json({ error: "Report nao encontrado" }, { status: 404 });
  if (report.status !== "pending") {
    return NextResponse.json({ error: "Report ja resolvido" }, { status: 409 });
  }

  const now = new Date().toISOString();

  if (parsed.data.action === "hide") {
    await admin.from("doctor_reviews").update({ status: "hidden" }).eq("id", report.review_id);
    await admin.from("doctor_review_reports")
      .update({ status: "accepted", resolved_at: now, resolved_by: auth.ctx.userId })
      .eq("id", reportId);
  } else {
    await admin.from("doctor_review_reports")
      .update({ status: "dismissed", resolved_at: now, resolved_by: auth.ctx.userId })
      .eq("id", reportId);
  }

  return NextResponse.json({ ok: true });
}
