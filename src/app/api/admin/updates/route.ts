import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";

const BodySchema = z.object({
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(2000),
  badge: z.string().trim().max(24).optional(),
  cta_label: z.string().trim().max(40).optional(),
  cta_href: z.string().trim().max(200).optional(),
  audience: z.enum(["patient", "doctor", "all"]).default("patient"),
  active: z.boolean().default(true),
});

export async function POST(request: NextRequest) {
  const auth = await requireRoleApi(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: "forbidden" }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_body", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("app_updates")
    .insert({
      title: parsed.data.title,
      body: parsed.data.body,
      badge: parsed.data.badge?.length ? parsed.data.badge : null,
      cta_label: parsed.data.cta_label?.length ? parsed.data.cta_label : null,
      cta_href: parsed.data.cta_href?.length ? parsed.data.cta_href : null,
      audience: parsed.data.audience,
      active: parsed.data.active,
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.id });
}
