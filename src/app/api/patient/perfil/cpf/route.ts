import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const bodySchema = z.object({
  cpf: z.string().regex(/^[0-9]{11}$/, "CPF deve ter 11 dígitos"),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let parsed;
  try {
    parsed = bodySchema.safeParse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!parsed.success) {
    return NextResponse.json({ error: "CPF inválido" }, { status: 400 });
  }

  const { error } = await supabase
    .from("profiles")
    .update({ cpf: parsed.data.cpf })
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Esse CPF já está em uso por outra conta." },
        { status: 409 },
      );
    }
    console.error("[cpf-update]", error);
    return NextResponse.json({ error: "Falha ao salvar CPF" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
