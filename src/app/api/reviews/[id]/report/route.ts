import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

const bodySchema = z.object({
  reason: z.string().trim().min(10).max(500),
});

export async function POST(request: NextRequest, { params }: { params: Params }) {
  const { id: review_id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let parsed;
  try {
    parsed = bodySchema.safeParse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!parsed.success) {
    return NextResponse.json({ error: "Motivo deve ter entre 10 e 500 caracteres" }, { status: 400 });
  }

  const { error } = await supabase.from("doctor_review_reports").insert({
    review_id,
    reporter_user_id: user.id,
    reason: parsed.data.reason,
    status: "pending",
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "Você já reportou esta avaliação" }, { status: 409 });
    }
    console.error("[reviews.report]", error);
    return NextResponse.json({ error: "Falha ao reportar" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
