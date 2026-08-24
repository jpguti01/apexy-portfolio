import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { listListedDoctors } from "@/lib/marketplace/queries";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  q: z.string().trim().min(1).max(80).optional(),
  city: z.string().trim().min(1).max(80).optional(),
  mode: z.enum(["online", "presencial"]).optional(),
});

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const parsed = querySchema.safeParse({
    q: url.searchParams.get("q") ?? undefined,
    city: url.searchParams.get("city") ?? undefined,
    mode: url.searchParams.get("mode") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query" }, { status: 400 });
  }

  const supabase = await createClient();
  try {
    const doctors = await listListedDoctors(supabase, {
      specialty: "nutricionista",
      ...parsed.data,
    });
    return NextResponse.json({ doctors });
  } catch (err) {
    console.error("[public/nutricionistas] list error", err);
    return NextResponse.json({ error: "Failed to load doctors" }, { status: 500 });
  }
}
