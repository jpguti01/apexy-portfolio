import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { validateReviewComment } from "@/lib/marketplace/review-filters";
import type { TablesUpdate } from "@/types/database";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

const patchSchema = z.object({
  stars: z.number().int().min(1).max(5).optional(),
  comment: z.string().max(1000).optional().nullable(),
});

export async function PATCH(request: NextRequest, { params }: { params: Params }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let parsed;
  try {
    parsed = patchSchema.safeParse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  if (parsed.data.comment !== undefined) {
    const filter = validateReviewComment(parsed.data.comment);
    if (!filter.ok) {
      return NextResponse.json(
        { error: `Comentário contém conteúdo não permitido (motivo: ${filter.reason})` },
        { status: 400 },
      );
    }
  }

  const update: TablesUpdate<"doctor_reviews"> = { updated_at: new Date().toISOString() };
  if (parsed.data.stars !== undefined) update.stars = parsed.data.stars;
  if (parsed.data.comment !== undefined) update.comment = parsed.data.comment;

  const { data, error } = await supabase
    .from("doctor_reviews")
    .update(update)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("[reviews.patch]", error);
    return NextResponse.json({ error: "Falha ao atualizar" }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Review não encontrada ou fora da janela de edição" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: NextRequest, { params }: { params: Params }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { error } = await supabase.from("doctor_reviews").delete().eq("id", id);
  if (error) {
    console.error("[reviews.delete]", error);
    return NextResponse.json({ error: "Falha ao deletar" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
